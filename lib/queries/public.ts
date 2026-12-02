import "server-only";
import { prisma } from "../prisma.ts";
import { HOME_CONTENT_KEY } from "../cms/keys.ts";
import { homeContentSchema, type HomeContent } from "../validations/cms-schema.ts";

// Contratos de lectura del contenido público administrado desde el CMS (RF-06, RF-07 a RF-15, RF-34 a RF-36).
// Un resultado vacío significa "sin datos todavía": la interfaz debe mostrar un estado vacío (RNF-07).

export type TimelineEventView = {
  id: string;
  title: string;
  description: string;
  date: string;
  endDate: string | null;
  isBootcamp: boolean;
  order: number;
};

export type PartnerView = {
  id: string;
  name: string;
  logoUrl: string;
  type: "SPONSOR" | "ALIADO";
  category: string | null;
  websiteUrl: string | null;
  order: number;
};

/** RF-07 a RF-11: hitos del cronograma en el orden definido en el CMS. */
export async function listTimelineEvents(): Promise<TimelineEventView[]> {
  const rows = await prisma.timelineEvent.findMany({ orderBy: [{ order: "asc" }, { date: "asc" }, { id: "asc" }] });
  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    description: row.description,
    date: row.date.toISOString(),
    endDate: row.endDate?.toISOString() ?? null,
    isBootcamp: row.isBootcamp,
    order: row.order,
  }));
}

/** RF-12 a RF-15: sponsors y aliados en el orden definido en el CMS. */
export async function listPartners(): Promise<PartnerView[]> {
  return prisma.partner.findMany({
    orderBy: [{ order: "asc" }, { name: "asc" }, { id: "asc" }],
    select: { id: true, name: true, logoUrl: true, type: true, category: true, websiteUrl: true, order: true },
  });
}

/** RF-01 a RF-06: bloque editable del Home; null si no existe o no cumple el esquema vigente. */
export async function getHomeContent(): Promise<HomeContent | null> {
  const row = await prisma.siteContent.findUnique({ where: { key: HOME_CONTENT_KEY }, select: { value: true } });
  const parsed = homeContentSchema.safeParse(row?.value);
  return parsed.success ? parsed.data : null;
}
