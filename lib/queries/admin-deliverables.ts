import "server-only";
import { prisma } from "../prisma.ts";
import { DELIVERABLES_BUCKET, signedUrl } from "../supabase/storage.ts";
import { DELIVERABLE_SLOTS, isStoragePath, type DeliverableSlot } from "../deliverables/rules.ts";
import { memberSelect, memberOrder, type TeamMemberView } from "./admin-teams.ts";
import { computeScoring, type Scoring } from "../admin/scoring.ts";

// Lecturas de las pestañas Entregables y Scoring de /admin (ADM-04, ADM-05). Solo participan los equipos aceptados.
// Cada página que las invoque debe llamar antes a requireRole("ADMIN").

const SLOT_TITLES = DELIVERABLE_SLOTS.map((slot) => slot.title);

export type SlotOverview = {
  key: DeliverableSlot["key"];
  title: string;
  description: string;
  /** Equipos aceptados, que son los que deben entregar. */
  teams: number;
  submitted: number;
  graded: number;
};

export async function getDeliverablesOverview(): Promise<SlotOverview[]> {
  const [teams, rows] = await Promise.all([
    prisma.team.count({ where: { status: "ACEPTADA" } }),
    prisma.deliverable.findMany({
      where: { title: { in: SLOT_TITLES }, team: { status: "ACEPTADA" } },
      select: { title: true, grade: true },
    }),
  ]);
  return DELIVERABLE_SLOTS.map((slot) => {
    const own = rows.filter((row) => row.title === slot.title);
    return {
      key: slot.key,
      title: slot.title,
      description: slot.description,
      teams,
      submitted: own.length,
      graded: own.filter((row) => row.grade !== null).length,
    };
  });
}

export type SubmissionRow = {
  teamId: string;
  teamName: string;
  members: TeamMemberView[];
  /** Entregables que el equipo ya presentó, de un total de DELIVERABLE_SLOTS.length. */
  progress: number;
  /** null cuando el equipo aún no entrega. */
  submission: {
    fileType: string;
    uploadedAt: string | null;
    /** Enlace para ver el archivo (URL firmada de corta duración) o el enlace de video registrado. */
    href: string | null;
    grade: number | null;
    gradedAt: string | null;
  } | null;
};

/** Equipos aceptados con su entrega de un entregable; `search` filtra por nombre de equipo, integrante o correo. */
export async function getSubmissions(slot: DeliverableSlot, search: string): Promise<SubmissionRow[]> {
  const q = search.trim();
  const teams = await prisma.team.findMany({
    where: {
      status: "ACEPTADA",
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              {
                members: {
                  some: {
                    OR: [
                      { name: { contains: q, mode: "insensitive" } },
                      { email: { contains: q, mode: "insensitive" } },
                      { universityCode: { contains: q, mode: "insensitive" } },
                    ],
                  },
                },
              },
            ],
          }
        : {}),
    },
    orderBy: [{ name: "asc" }, { id: "asc" }],
    take: 300,
    select: {
      id: true,
      name: true,
      members: { orderBy: memberOrder, select: memberSelect },
      deliverables: { where: { title: { in: SLOT_TITLES } } },
    },
  });

  const rows = await Promise.all(
    teams.map(async (team): Promise<SubmissionRow> => {
      const row = team.deliverables.find((item) => item.title === slot.title);
      let href: string | null = null;
      if (row) {
        try {
          href = isStoragePath(row.fileUrl) ? await signedUrl(DELIVERABLES_BUCKET, row.fileUrl) : row.fileUrl;
        } catch {
          // Sin Storage disponible la fila se muestra igual, solo sin enlace de descarga.
          href = null;
        }
      }
      return {
        teamId: team.id,
        teamName: team.name,
        members: team.members,
        progress: team.deliverables.length,
        submission: row
          ? {
              fileType: row.fileType,
              uploadedAt: row.uploadedAt?.toISOString() ?? null,
              href,
              grade: row.grade,
              gradedAt: row.gradedAt?.toISOString() ?? null,
            }
          : null,
      };
    }),
  );
  // Primero lo que espera calificación, luego lo ya calificado y al final lo no entregado.
  const order = (row: SubmissionRow) => (!row.submission ? 2 : row.submission.grade === null ? 0 : 1);
  return rows.sort((a, b) => order(a) - order(b) || a.teamName.localeCompare(b.teamName, "es"));
}

export type ScoringView = Scoring & { slots: { key: string; title: string }[]; teams: number };

export async function getScoring(): Promise<ScoringView> {
  const teams = await prisma.team.findMany({
    where: { status: "ACEPTADA" },
    select: {
      id: true,
      name: true,
      deliverables: { where: { title: { in: SLOT_TITLES } }, select: { title: true, grade: true, uploadedAt: true } },
    },
  });
  const keys = DELIVERABLE_SLOTS.map((slot) => slot.key);
  const lastTitle = DELIVERABLE_SLOTS[DELIVERABLE_SLOTS.length - 1].title;
  const inputs = teams.map((team) => ({
    id: team.id,
    name: team.name,
    submittedAt: team.deliverables.find((row) => row.title === lastTitle)?.uploadedAt?.toISOString() ?? null,
    grades: Object.fromEntries(
      DELIVERABLE_SLOTS.map((slot) => [slot.key, team.deliverables.find((row) => row.title === slot.title)?.grade ?? null]),
    ),
  }));
  return {
    ...computeScoring(inputs, keys),
    slots: DELIVERABLE_SLOTS.map((slot) => ({ key: slot.key, title: slot.title })),
    teams: teams.length,
  };
}
