import "server-only";
import { prisma } from "../prisma.ts";
import { BOOTCAMP_CONTENT_KEY, HERO_IMAGES_KEY, HOME_CONTENT_KEY, LANDING_EDITORIAL_KEY } from "../cms/keys.ts";
import { DEFAULT_LANDING_EDITORIAL, landingEditorialSchema } from "../cms/landing-editorial.ts";
import { defaultHeroImages, heroImagesSchema } from "../cms/hero-images.ts";
import { storedBootcampDetailsSchema, emptyBootcampDetails } from "../cms/bootcamp.ts";
import { BOOTCAMP_SESSIONS } from "../competition-program.ts";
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

export async function listAdditionalTimelineEvents(bootcampSessions = BOOTCAMP_SESSIONS): Promise<TimelineEventView[]> {
  const events = await listTimelineEvents();
  const bootcampProgram = [...BOOTCAMP_SESSIONS, ...bootcampSessions];
  return events.filter((event) => {
    if (!event.isBootcamp) return true;
    const title = event.title.trim().toLocaleLowerCase('es-PE');
    const date = event.date.slice(0, 10);
    return !bootcampProgram.some((item) => {
      if (item.date !== date) return false;
      if (item.title.toLocaleLowerCase('es-PE') === title) return true;
      const label = item.label.toLocaleLowerCase('es-PE');
      return title === label || title.startsWith(label + ':');
    });
  });
}

/** RF-12 a RF-15: sponsors y aliados en el orden definido en el CMS. */
export async function listPartners(): Promise<PartnerView[]> {
  return prisma.partner.findMany({
    orderBy: [{ order: "asc" }, { name: "asc" }, { id: "asc" }],
    select: { id: true, name: true, logoUrl: true, type: true, category: true, websiteUrl: true, order: true },
  });
}

export type OrganizerView = {
  id: string;
  name: string;
  role: string;
  group: "CAMPUS" | "AREA";
  photoUrl: string | null;
  linkedinUrl: string | null;
  order: number;
};

export type PastWinnerView = {
  id: string;
  edition: number;
  place: number;
  teamName: string;
  description: string;
  photoUrl: string | null;
  linkedinUrl: string | null;
  order: number;
  members: { id: string; name: string; photoUrl: string | null; linkedinUrl: string | null; order: number }[];
};

/** RF-17: equipo organizador; primero la dirección de campus y luego las áreas, según el orden del CMS. */
export async function listOrganizers(): Promise<OrganizerView[]> {
  return prisma.organizerProfile.findMany({
    orderBy: [{ group: "asc" }, { order: "asc" }, { name: "asc" }, { id: "asc" }],
    select: { id: true, name: true, role: true, group: true, photoUrl: true, linkedinUrl: true, order: true },
  });
}

/** RF-18: ganadores de ediciones pasadas, de la edición más reciente a la más antigua y por puesto. */
export async function listPastWinners(edition?: number): Promise<PastWinnerView[]> {
  return prisma.pastWinner.findMany({
    where: edition === undefined ? {} : { edition },
    orderBy: [{ edition: "desc" }, { place: "asc" }],
    select: {
      id: true,
      edition: true,
      place: true,
      teamName: true,
      description: true,
      photoUrl: true,
      linkedinUrl: true,
      order: true,
      members: {
        orderBy: [{ order: "asc" }, { name: "asc" }, { id: "asc" }],
        select: { id: true, name: true, photoUrl: true, linkedinUrl: true, order: true },
      },
    },
  });
}

/** RF-01 a RF-06: bloque editable del Home; null si no existe o no cumple el esquema vigente. */
export async function getHomeContent(): Promise<HomeContent | null> {
  const { content } = await getHomeContentRecord();
  return content;
}

export async function getHomeContentRecord() {
  const row = await prisma.siteContent.findUnique({
    where: { key: HOME_CONTENT_KEY },
    select: { value: true, updatedAt: true },
  });
  const parsed = homeContentSchema.safeParse(row?.value);
  return { content: parsed.success ? parsed.data : null, version: row?.updatedAt.toISOString() ?? "" };
}

export async function getBootcampDetails() {
  const row = await prisma.siteContent.findUnique({
    where: { key: BOOTCAMP_CONTENT_KEY },
    select: { value: true, updatedAt: true },
  });
  const parsed = storedBootcampDetailsSchema.safeParse(row?.value);
  return {
    details: parsed.success ? parsed.data : emptyBootcampDetails,
    version: row?.updatedAt.toISOString() ?? '',
  };
}

export async function getHeroImages() {
  const row = await prisma.siteContent.findUnique({
    where: { key: HERO_IMAGES_KEY },
    select: { value: true, updatedAt: true },
  });
  const parsed = heroImagesSchema.safeParse(row?.value);
  return { images: parsed.success ? parsed.data : defaultHeroImages, version: row?.updatedAt.toISOString() ?? '' };
}

export async function getLandingEditorial() {
  const row = await prisma.siteContent.findUnique({
    where: { key: LANDING_EDITORIAL_KEY },
    select: { value: true, updatedAt: true },
  });
  const parsed = landingEditorialSchema.safeParse(row?.value);
  return { content: parsed.success ? parsed.data : DEFAULT_LANDING_EDITORIAL, version: row?.updatedAt.toISOString() ?? '' };
}
