"use server";

// Issue #11 — CRUD de contenido público (RF-06, RF-11, RF-15, RF-34, RF-35, RF-36).
// Cada acción: requireRole("ADMIN") → Zod → Prisma → revalidatePath de las rutas públicas.
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/session";
import type { ActionResult } from "@/lib/actions/types";
import { mergeHomeContent } from "@/lib/cms/home-content";
import { HOME_CONTENT_KEY } from "@/lib/cms/keys";
import { getHomeContentRecord } from "@/lib/queries/public";
import { removePublicAsset, uploadCmsImage } from "@/lib/supabase/public-assets";
import {
  fieldErrors,
  homeContentSchema,
  partnerSchema,
  reorderSchema,
  timelineEventSchema,
} from "@/lib/validations/cms-schema";

const INVALID = "Revisa los datos marcados.";
const FAILED = "No se pudo guardar el cambio. Inténtalo nuevamente.";

function refreshPublic() {
  revalidatePath("/");
  revalidatePath("/cronograma");
  revalidatePath("/sponsors");
  revalidatePath("/admin/cms", "layout");
}

function fail(error: unknown, tag: string): ActionResult<never> {
  unstable_rethrow(error);
  console.error(`[${tag}]`, error);
  return { success: false, message: FAILED };
}

function hasCode(error: unknown, code: string): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === code;
}

// ================================================================== Home (RF-06)
/** Guarda solo los campos enviados; el resto del Home conserva su valor vigente. */
export async function updateHomeContentAction(formData: FormData): Promise<ActionResult> {
  await requireRole("ADMIN");
  const version = formData.get("version");
  if (typeof version !== "string" || (version && Number.isNaN(Date.parse(version))))
    return { success: false, message: INVALID };
  const conflict = "Otra persona cambió la landing. Recarga la página antes de guardar.";
  try {
    const current = await getHomeContentRecord();
    if (version !== current.version) return { success: false, message: conflict };
    const merged = mergeHomeContent(current.content, formData);
    const parsed = homeContentSchema.safeParse(merged);
    if (!parsed.success) return { success: false, message: INVALID, errors: fieldErrors(parsed.error) };
    const value = parsed.data as Prisma.InputJsonObject;
    if (version) {
      const update = await prisma.siteContent.updateMany({
        where: { key: HOME_CONTENT_KEY, updatedAt: new Date(version) },
        data: { value },
      });
      if (!update.count) return { success: false, message: conflict };
    } else {
      await prisma.siteContent.create({ data: { key: HOME_CONTENT_KEY, value } });
    }
    refreshPublic();
    revalidatePath("/bootcamp");
    return { success: true, message: "Cambios publicados." };
  } catch (error) {
    if (hasCode(error, "P2002")) return { success: false, message: conflict };
    return fail(error, "UPDATE_HOME_ERROR");
  }
}

// ============================================================ Cronograma (RF-11, RF-35)
const TIMELINE_CONFLICT = "El cronograma cambió. Recarga la página antes de continuar.";

function timelineFields(formData: FormData) {
  return timelineEventSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    date: formData.get("date"),
    endDate: formData.get("endDate") || undefined,
    isBootcamp: formData.getAll("isBootcamp").includes("on"),
  });
}

export async function createTimelineEventAction(formData: FormData): Promise<ActionResult<{ id: string }>> {
  await requireRole("ADMIN");
  const parsed = timelineFields(formData);
  if (!parsed.success) return { success: false, message: INVALID, errors: fieldErrors(parsed.error) };
  let photoUrl: string | undefined;
  try {
    const photo = await uploadCmsImage(formData.get("photo"), "timeline");
    if (photo.error) return { success: false, message: photo.error, errors: { photo: [photo.error] } };
    photoUrl = photo.url;
    const event = await prisma.$transaction(async (tx) => {
      const last = await tx.timelineEvent.aggregate({ _max: { order: true } });
      return tx.timelineEvent.create({
        data: { ...parsed.data, photoUrl, order: (last._max.order ?? -1) + 1 },
        select: { id: true },
      });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    refreshPublic();
    return { success: true, message: "Hito creado.", data: event };
  } catch (error) {
    if (photoUrl) await removePublicAsset(photoUrl);
    if (hasCode(error, "P2034")) return { success: false, message: TIMELINE_CONFLICT };
    return fail(error, "CREATE_TIMELINE_ERROR");
  }
}

export async function updateTimelineEventAction(id: string, formData: FormData): Promise<ActionResult> {
  await requireRole("ADMIN");
  const parsed = timelineFields(formData);
  if (!parsed.success) return { success: false, message: INVALID, errors: fieldErrors(parsed.error) };
  let uploaded: string | undefined;
  try {
    const current = await prisma.timelineEvent.findUnique({ where: { id: String(id) }, select: { photoUrl: true } });
    if (!current) return { success: false, message: "El hito ya no existe." };
    const photo = await uploadCmsImage(formData.get("photo"), "timeline");
    if (photo.error) return { success: false, message: photo.error, errors: { photo: [photo.error] } };
    uploaded = photo.url;
    await prisma.timelineEvent.update({
      where: { id: String(id) },
      data: { ...parsed.data, endDate: parsed.data.endDate ?? null, ...(uploaded ? { photoUrl: uploaded } : {}) },
    });
    if (uploaded && current.photoUrl) await removePublicAsset(current.photoUrl);
    refreshPublic();
    return { success: true, message: "Hito actualizado." };
  } catch (error) {
    if (uploaded) await removePublicAsset(uploaded);
    if (hasCode(error, "P2025")) return { success: false, message: "El hito ya no existe." };
    return fail(error, "UPDATE_TIMELINE_ERROR");
  }
}

export async function deleteTimelineEventAction(id: string): Promise<ActionResult> {
  await requireRole("ADMIN");
  try {
    const deleted = await prisma.timelineEvent.delete({ where: { id: String(id) }, select: { photoUrl: true } });
    if (deleted.photoUrl) await removePublicAsset(deleted.photoUrl);
    refreshPublic();
    return { success: true, message: "Hito eliminado." };
  } catch (error) {
    if (hasCode(error, "P2025")) return { success: false, message: "El hito ya no existe." };
    return fail(error, "DELETE_TIMELINE_ERROR");
  }
}

export async function reorderTimelineEventsAction(orderedIds: string[], previousOrder?: string[]): Promise<ActionResult> {
  await requireRole("ADMIN");
  const parsed = reorderSchema.safeParse(orderedIds);
  if (!parsed.success) return { success: false, message: INVALID, errors: fieldErrors(parsed.error) };
  try {
    const reordered = await prisma.$transaction(async (tx) => {
      const rows = await tx.timelineEvent.findMany({
        orderBy: [{ order: "asc" }, { date: "asc" }, { id: "asc" }],
        select: { id: true },
      });
      const ids = new Set(rows.map(row => row.id));
      if (ids.size !== parsed.data.length || !parsed.data.every(id => ids.has(id))) return false;
      if (previousOrder !== undefined && (!Array.isArray(previousOrder)
        || previousOrder.length !== rows.length || rows.some((row, index) => row.id !== previousOrder[index])))
        return false;

      for (const [order, id] of parsed.data.entries()) {
        await tx.timelineEvent.update({ where: { id }, data: { order } });
      }
      return true;
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    if (!reordered) return { success: false, message: TIMELINE_CONFLICT };
    refreshPublic();
    return { success: true, message: "Cronograma reordenado." };
  } catch (error) {
    if (hasCode(error, "P2034") || hasCode(error, "P2025")) return { success: false, message: TIMELINE_CONFLICT };
    return fail(error, "REORDER_TIMELINE_ERROR");
  }
}

// ======================================================== Aliados (RF-15, RF-35, RF-36)
// FormData: name, type, category?, websiteUrl?, logo (File opcional; sin logo, la landing muestra el nombre como marcador).
function partnerFields(formData: FormData) {
  const value = (key: string) => {
    const raw = formData.get(key);
    return typeof raw === "string" ? raw : undefined;
  };
  return partnerSchema.safeParse({
    name: value("name"),
    type: value("type"),
    category: value("category"),
    websiteUrl: value("websiteUrl") ?? "",
  });
}

export async function createPartnerAction(formData: FormData): Promise<ActionResult<{ id: string }>> {
  await requireRole("ADMIN");
  const parsed = partnerFields(formData);
  if (!parsed.success) return { success: false, message: INVALID, errors: fieldErrors(parsed.error) };
  let logoUrl: string | undefined;
  try {
    const logo = await uploadCmsImage(formData.get("logo"), "logos");
    if (logo.error) return { success: false, message: logo.error, errors: { logo: [logo.error] } };
    logoUrl = logo.url;
    const last = await prisma.partner.aggregate({ _max: { order: true } });
    const partner = await prisma.partner.create({
      data: { ...parsed.data, logoUrl: logoUrl ?? "", order: (last._max.order ?? -1) + 1 },
      select: { id: true },
    });
    refreshPublic();
    return { success: true, message: "Aliado creado.", data: partner };
  } catch (error) {
    if (logoUrl) await removePublicAsset(logoUrl); // compensación: no dejar el logo huérfano
    return fail(error, "CREATE_PARTNER_ERROR");
  }
}

export async function updatePartnerAction(id: string, formData: FormData): Promise<ActionResult> {
  await requireRole("ADMIN");
  const parsed = partnerFields(formData);
  if (!parsed.success) return { success: false, message: INVALID, errors: fieldErrors(parsed.error) };
  let newLogo: string | undefined;
  try {
    const current = await prisma.partner.findUnique({ where: { id: String(id) }, select: { logoUrl: true } });
    if (!current) return { success: false, message: "El aliado ya no existe." };
    const logo = await uploadCmsImage(formData.get("logo"), "logos");
    if (logo.error) return { success: false, message: logo.error, errors: { logo: [logo.error] } };
    newLogo = logo.url;
    await prisma.partner.update({
      where: { id: String(id) },
      data: {
        ...parsed.data,
        category: parsed.data.category ?? null,
        websiteUrl: parsed.data.websiteUrl ?? null,
        ...(newLogo ? { logoUrl: newLogo } : {}),
      },
    });
    if (newLogo) await removePublicAsset(current.logoUrl); // el logo anterior se borra solo tras guardar
    refreshPublic();
    return { success: true, message: "Aliado actualizado." };
  } catch (error) {
    if (newLogo) await removePublicAsset(newLogo);
    return fail(error, "UPDATE_PARTNER_ERROR");
  }
}

export async function deletePartnerAction(id: string): Promise<ActionResult> {
  await requireRole("ADMIN");
  try {
    const deleted = await prisma.partner.delete({ where: { id: String(id) }, select: { logoUrl: true } });
    await removePublicAsset(deleted.logoUrl);
    refreshPublic();
    return { success: true, message: "Aliado eliminado." };
  } catch (error) {
    if (hasCode(error, "P2025")) return { success: false, message: "El aliado ya no existe." };
    return fail(error, "DELETE_PARTNER_ERROR");
  }
}

export async function reorderPartnersAction(orderedIds: string[]): Promise<ActionResult> {
  await requireRole("ADMIN");
  const parsed = reorderSchema.safeParse(orderedIds);
  if (!parsed.success) return { success: false, message: INVALID, errors: fieldErrors(parsed.error) };
  try {
    const [count, total] = await Promise.all([
      prisma.partner.count({ where: { id: { in: parsed.data } } }),
      prisma.partner.count(),
    ]);
    if (count !== parsed.data.length || count !== total)
      return { success: false, message: "La lista no coincide con los aliados actuales. Recarga la página." };
    await prisma.$transaction(
      parsed.data.map((partnerId, order) => prisma.partner.update({ where: { id: partnerId }, data: { order } })),
    );
    refreshPublic();
    return { success: true, message: "Aliados reordenados." };
  } catch (error) {
    return fail(error, "REORDER_PARTNERS_ERROR");
  }
}
