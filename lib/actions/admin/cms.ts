"use server";

// Issue #11 — CRUD de contenido público (RF-06, RF-11, RF-15, RF-34, RF-35, RF-36).
// Cada acción: requireRole("ADMIN") → Zod → Prisma → revalidatePath de las rutas públicas.
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/session";
import type { ActionResult } from "@/lib/actions/types";
import { HOME_CONTENT_KEY } from "@/lib/cms/keys";
import { removePublicAsset, uploadCmsImage } from "@/lib/supabase/public-assets";
import {
  fieldErrors,
  homeContentSchema,
  partnerSchema,
  reorderSchema,
  timelineEventSchema,
  type HomeContent,
} from "@/lib/validations/cms-schema";

const INVALID = "Revisa los datos marcados.";
const FAILED = "No se pudo guardar el cambio. Inténtalo nuevamente.";

function refreshPublic() {
  revalidatePath("/");
  revalidatePath("/cronograma");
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
export async function updateHomeContentAction(input: HomeContent, version?: string): Promise<ActionResult> {
  await requireRole("ADMIN");
  const parsed = homeContentSchema.safeParse(input);
  if (!parsed.success) return { success: false, message: INVALID, errors: fieldErrors(parsed.error) };
  if (version !== undefined && (typeof version !== "string" || (version && Number.isNaN(Date.parse(version)))))
    return { success: false, message: INVALID };
  const conflict = "Otra persona cambió el inicio. Recarga la página antes de guardar.";
  try {
    const value = parsed.data as Prisma.InputJsonObject;
    if (version === undefined) {
      await prisma.siteContent.upsert({
        where: { key: HOME_CONTENT_KEY },
        create: { key: HOME_CONTENT_KEY, value },
        update: { value },
      });
    } else if (version) {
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
    revalidatePath("/admin/textos-inicio");
    return { success: true, message: "Contenido del Home actualizado." };
  } catch (error) {
    if (hasCode(error, "P2002"))
      return { success: false, message: conflict };
    return fail(error, "UPDATE_HOME_ERROR");
  }
}

// ============================================================ Cronograma (RF-11, RF-35)
const TIMELINE_CONFLICT = "El cronograma cambió. Recarga la página antes de continuar.";

function refreshTimeline() {
  refreshPublic();
  revalidatePath("/admin/cronograma");
}

export async function createTimelineEventAction(input: unknown): Promise<ActionResult<{ id: string }>> {
  await requireRole("ADMIN");
  const parsed = timelineEventSchema.safeParse(input);
  if (!parsed.success) return { success: false, message: INVALID, errors: fieldErrors(parsed.error) };
  try {
    const event = await prisma.$transaction(async (tx) => {
      const last = await tx.timelineEvent.aggregate({ _max: { order: true } });
      return tx.timelineEvent.create({
        data: { ...parsed.data, order: (last._max.order ?? -1) + 1 },
        select: { id: true },
      });
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
    refreshTimeline();
    return { success: true, message: "Hito creado.", data: event };
  } catch (error) {
    if (hasCode(error, "P2034")) return { success: false, message: TIMELINE_CONFLICT };
    return fail(error, "CREATE_TIMELINE_ERROR");
  }
}

export async function updateTimelineEventAction(id: string, input: unknown): Promise<ActionResult> {
  await requireRole("ADMIN");
  const parsed = timelineEventSchema.safeParse(input);
  if (!parsed.success) return { success: false, message: INVALID, errors: fieldErrors(parsed.error) };
  try {
    await prisma.timelineEvent.update({ where: { id: String(id) }, data: { ...parsed.data, endDate: parsed.data.endDate ?? null } });
    refreshTimeline();
    return { success: true, message: "Hito actualizado." };
  } catch (error) {
    if (hasCode(error, "P2025")) return { success: false, message: "El hito ya no existe." };
    return fail(error, "UPDATE_TIMELINE_ERROR");
  }
}

export async function deleteTimelineEventAction(id: string): Promise<ActionResult> {
  await requireRole("ADMIN");
  try {
    await prisma.timelineEvent.delete({ where: { id: String(id) } });
    refreshTimeline();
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
    refreshTimeline();
    return { success: true, message: "Cronograma reordenado." };
  } catch (error) {
    if (hasCode(error, "P2034") || hasCode(error, "P2025")) return { success: false, message: TIMELINE_CONFLICT };
    return fail(error, "REORDER_TIMELINE_ERROR");
  }
}

// ======================================================== Aliados (RF-15, RF-35, RF-36)
// FormData: name, type, category?, websiteUrl?, logo (File; obligatorio al crear, opcional al editar).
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
    if (!logo.url) return { success: false, message: "Sube el logo del aliado.", errors: { logo: ["Sube el logo del aliado."] } };
    logoUrl = logo.url;
    const last = await prisma.partner.aggregate({ _max: { order: true } });
    const partner = await prisma.partner.create({
      data: { ...parsed.data, logoUrl, order: (last._max.order ?? -1) + 1 },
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
