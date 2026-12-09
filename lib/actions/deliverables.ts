"use server";

// Issue #8 — Carga y gestión de entregables (RF-24, RF-25, RF-26, RNF-03).
import { unstable_rethrow } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentTeamId } from "@/lib/auth/team";
import { countStrandedUploads } from "@/lib/deliverables/cleanup";
import { MAX_STRANDED_PER_SLOT } from "@/lib/deliverables/orphans";
import type { ActionResult } from "@/lib/actions/types";
import {
  DELIVERABLES_BUCKET,
  createUploadTarget,
  downloadObject,
  removeObject,
  signedUrl,
} from "@/lib/supabase/storage";
import {
  buildStoragePath,
  checkFile,
  deliverableKeySchema,
  DELIVERABLE_SLOTS,
  findSlot,
  isStoragePath,
  isWithinDeadline,
  parseDeadline,
  parseOwnUploadPath,
  uploadConfirmSchema,
  uploadRequestSchema,
  videoLinkSchema,
  type DeliverableFileType,
  type DeliverableSlotKey,
  type DeliverableStatusValue,
} from "@/lib/deliverables/rules";

export type DeliverableView = {
  key: DeliverableSlotKey;
  title: string;
  accepts: readonly DeliverableFileType[];
  status: DeliverableStatusValue;
  fileType: string | null;
  uploadedAt: string | null;
  viewUrl: string | null; // URL firmada (archivos) o el enlace de video
  canReplace: boolean;
  /** Nota de la directiva de 0 a 20 (PTE-06); null mientras no está calificado. */
  grade: number | null;
};

const NO_TEAM: ActionResult = {
  success: false,
  message: "Tu cuenta aún no está vinculada a un equipo. Completa primero tu inscripción.",
};

function deadline(): Date | null {
  return parseDeadline(process.env.DELIVERABLES_DEADLINE);
}

async function toView(
  slot: (typeof DELIVERABLE_SLOTS)[number],
  row:
    | { status: DeliverableStatusValue; fileType: string; fileUrl: string; uploadedAt: Date | null; grade: number | null }
    | undefined,
  open: boolean,
): Promise<DeliverableView> {
  let viewUrl: string | null = null;
  if (row) viewUrl = isStoragePath(row.fileUrl) ? await signedUrl(DELIVERABLES_BUCKET, row.fileUrl) : row.fileUrl;
  return {
    key: slot.key,
    title: slot.title,
    accepts: slot.accepts,
    status: row?.status ?? "PENDIENTE",
    fileType: row?.fileType ?? null,
    uploadedAt: row?.uploadedAt?.toISOString() ?? null,
    viewUrl,
    canReplace: open,
    grade: row?.grade ?? null,
  };
}

/** RF-26: estado de todos los entregables del equipo de la sesión. */
export async function getMyDeliverablesAction(): Promise<ActionResult<DeliverableView[]>> {
  try {
    const teamId = await getCurrentTeamId();
    if (!teamId) return NO_TEAM as ActionResult<DeliverableView[]>;

    const rows = await prisma.deliverable.findMany({
      where: { teamId, title: { in: DELIVERABLE_SLOTS.map((slot) => slot.title) } },
      orderBy: { updatedAt: "desc" },
    });
    const open = isWithinDeadline(new Date(), deadline());
    const views = await Promise.all(
      DELIVERABLE_SLOTS.map((slot) => toView(slot, rows.find((row) => row.title === slot.title), open)),
    );
    return { success: true, message: "Estado de entregables obtenido.", data: views };
  } catch (error) {
    unstable_rethrow(error);
    console.error("[GET_DELIVERABLES_ERROR]", error);
    return { success: false, message: "No se pudo consultar el estado de los entregables." };
  }
}

/** RF-26: estado de un entregable puntual ("PENDIENTE", "SUBIDO" o "RECIBIDO"). */
export async function getDeliverableStatusAction(key: string): Promise<ActionResult<DeliverableView>> {
  const parsedKey = deliverableKeySchema.safeParse(key);
  if (!parsedKey.success) return { success: false, message: "Entregable no reconocido." };
  const all = await getMyDeliverablesAction();
  if (!all.success || !all.data) return { success: false, message: all.message };
  const view = all.data.find((item) => item.key === parsedKey.data);
  return view
    ? { success: true, message: `Estado: ${view.status}.`, data: view }
    : { success: false, message: "Entregable no reconocido." };
}

export type UploadTarget = { bucket: string; path: string; token: string; contentType: string };

const DEADLINE_CLOSED: ActionResult = {
  success: false,
  message: "El plazo de entrega terminó. Ya no se pueden subir ni reemplazar archivos.",
};

function acceptsFiles(slot: (typeof DELIVERABLE_SLOTS)[number]): boolean {
  return (slot.accepts as readonly string[]).some((type) => type !== "LINK");
}

// Una vez guardada la nueva referencia se borra el archivo reemplazado (si era un objeto de Storage distinto).
async function discardReplaced(existing: { fileUrl: string } | null, keep: string | null) {
  if (existing && isStoragePath(existing.fileUrl) && existing.fileUrl !== keep)
    await removeObject(DELIVERABLES_BUCKET, existing.fileUrl);
}

/**
 * RF-24, RF-25, RF-26, RNF-03: primer paso de la subida de un PDF o DOCX.
 * Valida el archivo declarado y devuelve una URL firmada para subirlo directo a Storage desde el navegador
 * (el archivo no pasa por el servidor, que en Vercel limita los cuerpos a 4,5 MB).
 */
export async function requestDeliverableUploadAction(input: unknown): Promise<ActionResult<UploadTarget>> {
  try {
    const teamId = await getCurrentTeamId();
    if (!teamId) return NO_TEAM as ActionResult<UploadTarget>;

    const parsed = uploadRequestSchema.safeParse(input);
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? "Solicitud de subida inválida.";
      return { success: false, message };
    }
    const { key, fileName, fileSize, mimeType, head } = parsed.data;
    const slot = findSlot(key)!;
    if (!acceptsFiles(slot)) return { success: false, message: "Este entregable se registra con un enlace." };
    if (!isWithinDeadline(new Date(), deadline())) return DEADLINE_CLOSED as ActionResult<UploadTarget>;

    // Límite de objetos sin referenciar por equipo y entregable, para que nadie llene el bucket entre limpiezas.
    // Si no se puede consultar Storage, la solicitud continúa: el límite es una protección, no un requisito.
    try {
      const current = await prisma.deliverable.findUnique({
        where: { teamId_title: { teamId, title: slot.title } },
        select: { fileUrl: true },
      });
      const stranded = await countStrandedUploads({
        bucket: DELIVERABLES_BUCKET,
        teamId,
        key: slot.key,
        currentPath: current?.fileUrl ?? null,
      });
      if (stranded >= MAX_STRANDED_PER_SLOT)
        return { success: false, message: "Hay demasiadas subidas pendientes para este entregable. Inténtalo de nuevo más tarde." };
    } catch (limitError) {
      console.error("[STRANDED_UPLOADS_CHECK_ERROR]", limitError);
    }

    // La firma del archivo la declara el cliente: solo sirve para rechazar pronto. La verificación real
    // se repite sobre el objeto almacenado al confirmar.
    const check = checkFile({ name: fileName, size: fileSize, type: mimeType, head: Uint8Array.from(head) }, slot.accepts);
    if (!check.ok) return { success: false, message: check.message, errors: { file: [check.message] } };

    const path = buildStoragePath(teamId, slot.key, check.extension, new Date());
    const target = await createUploadTarget(DELIVERABLES_BUCKET, path);
    return {
      success: true,
      message: "Subida autorizada.",
      data: { bucket: DELIVERABLES_BUCKET, path: target.path, token: target.token, contentType: check.contentType },
    };
  } catch (error) {
    unstable_rethrow(error);
    console.error("[REQUEST_UPLOAD_ERROR]", error);
    return { success: false, message: "No se pudo preparar la subida. Inténtalo nuevamente." };
  }
}

/**
 * Segundo paso de la subida: verifica el objeto ya almacenado (propietario, tamaño, formato y firma real)
 * y recién entonces registra o reemplaza el entregable. Un objeto inválido se elimina.
 */
export async function confirmDeliverableUploadAction(input: unknown): Promise<ActionResult<DeliverableView>> {
  try {
    const teamId = await getCurrentTeamId();
    if (!teamId) return NO_TEAM as ActionResult<DeliverableView>;

    const parsed = uploadConfirmSchema.safeParse(input);
    if (!parsed.success) return { success: false, message: "Confirmación de subida inválida." };
    const { key, path } = parsed.data;
    const slot = findSlot(key)!;

    // La ruta debe pertenecer a este equipo y entregable: nunca se registra el objeto de otro equipo.
    const extension = parseOwnUploadPath(path, teamId, key);
    if (!extension || !acceptsFiles(slot)) return { success: false, message: "Archivo no reconocido." };
    if (!isWithinDeadline(new Date(), deadline())) {
      await removeObject(DELIVERABLES_BUCKET, path);
      return DEADLINE_CLOSED as ActionResult<DeliverableView>;
    }

    const existing = await prisma.deliverable.findUnique({
      where: { teamId_title: { teamId, title: slot.title } },
    });
    // Confirmación repetida del mismo objeto: no hay nada más que hacer.
    if (existing?.fileUrl === path)
      return { success: true, message: "Archivo subido correctamente.", data: await toView(slot, existing, true) };

    const blob = await downloadObject(DELIVERABLES_BUCKET, path);
    if (!blob) return { success: false, message: "No se encontró el archivo subido. Inténtalo nuevamente." };

    const head = new Uint8Array(await blob.slice(0, 8).arrayBuffer());
    const check = checkFile({ name: `archivo.${extension}`, size: blob.size, type: blob.type, head }, slot.accepts);
    if (!check.ok) {
      await removeObject(DELIVERABLES_BUCKET, path);
      return { success: false, message: check.message, errors: { file: [check.message] } };
    }

    const now = new Date();
    let saved;
    try {
      saved = await saveRow({ teamId, title: slot.title, fileType: check.fileType, fileUrl: path, now });
    } catch (dbError) {
      // Compensación: si la BD falla, no se deja el objeto nuevo huérfano y el anterior sigue vigente.
      await removeObject(DELIVERABLES_BUCKET, path);
      throw dbError;
    }
    await discardReplaced(existing, path);

    return {
      success: true,
      message: existing ? "Archivo reemplazado correctamente." : "Archivo subido correctamente.",
      data: await toView(slot, saved, true),
    };
  } catch (error) {
    unstable_rethrow(error);
    console.error("[CONFIRM_UPLOAD_ERROR]", error);
    return { success: false, message: "No se pudo registrar el entregable. Inténtalo nuevamente." };
  }
}

/** RF-24, RF-25: registra o reemplaza el enlace de video (el cuerpo es mínimo, no requiere subida directa). */
export async function saveDeliverableLinkAction(input: { key: string; videoUrl: string }): Promise<ActionResult<DeliverableView>> {
  try {
    const teamId = await getCurrentTeamId();
    if (!teamId) return NO_TEAM as ActionResult<DeliverableView>;

    const parsedKey = deliverableKeySchema.safeParse(input?.key);
    if (!parsedKey.success)
      return { success: false, message: "Entregable no reconocido.", errors: { key: ["Entregable no reconocido."] } };
    const slot = findSlot(parsedKey.data)!;
    if (!(slot.accepts as readonly string[]).includes("LINK"))
      return { success: false, message: "Este entregable se sube como archivo." };
    if (!isWithinDeadline(new Date(), deadline())) return DEADLINE_CLOSED as ActionResult<DeliverableView>;

    const link = videoLinkSchema.safeParse(typeof input.videoUrl === "string" ? input.videoUrl : "");
    if (!link.success) {
      const message = link.error.issues[0]?.message ?? "Enlace inválido.";
      return { success: false, message, errors: { videoUrl: [message] } };
    }

    const existing = await prisma.deliverable.findUnique({
      where: { teamId_title: { teamId, title: slot.title } },
    });
    const saved = await saveRow({ teamId, title: slot.title, fileType: "LINK", fileUrl: link.data, now: new Date() });
    await discardReplaced(existing, null);
    return {
      success: true,
      message: existing ? "Enlace reemplazado correctamente." : "Enlace registrado correctamente.",
      data: await toView(slot, saved, true),
    };
  } catch (error) {
    unstable_rethrow(error);
    console.error("[SAVE_LINK_ERROR]", error);
    return { success: false, message: "No se pudo registrar el enlace. Inténtalo nuevamente." };
  }
}

// Un entregable por equipo y título (restricción única): dos cargas simultáneas actualizan la misma fila
// en lugar de crear duplicados.
async function saveRow(input: { teamId: string; title: string; fileType: string; fileUrl: string; now: Date }) {
  const data = {
    fileType: input.fileType,
    fileUrl: input.fileUrl,
    status: "SUBIDO" as const,
    uploadedAt: input.now,
    // Un archivo nuevo invalida la revisión anterior del administrador (RF-38).
    reviewStatus: "SIN_REVISAR" as const,
    reviewNotes: null,
    reviewedAt: null,
  };
  return prisma.deliverable.upsert({
    where: { teamId_title: { teamId: input.teamId, title: input.title } },
    update: data,
    create: { ...data, teamId: input.teamId, title: input.title },
  });
}
