import "server-only";
import { prisma } from "../prisma.ts";
import { DELIVERABLE_SLOTS, isWithinDeadline } from "../deliverables/rules.ts";

// Contratos de lectura del portal del postulante (RF-42 a RF-46).
// Las funciones reciben identificadores ya verificados por la sesión; nunca leen datos del cliente.

export type TeamMemberView = {
  id: string;
  name: string;
  email: string;
  universityCode: string | null;
  phone: string | null;
  isLeader: boolean;
};

export type TeamView = {
  id: string;
  name: string;
  registeredAt: string;
  members: TeamMemberView[];
};

export type DeliverableReviewView = {
  title: string;
  status: "PENDIENTE" | "SUBIDO" | "RECIBIDO";
  reviewStatus: "SIN_REVISAR" | "VALIDO" | "OBSERVADO";
  reviewNotes: string | null;
  reviewedAt: string | null;
  uploadedAt: string | null;
};

export type PortalSummary = {
  team: { id: string; name: string; memberCount: number; registeredAt: string };
  deliverables: { required: number; uploaded: number; pending: number; valid: number; observed: number };
  deadline: string | null;
  isOpen: boolean;
};

/** Equipo del usuario, o null si la cuenta aún no está vinculada a uno. */
export async function findTeamIdByUserId(userId: string): Promise<string | null> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { teamId: true } });
  return user?.teamId ?? null;
}

/** RF-43: datos del equipo y de sus integrantes. */
export async function getTeamView(teamId: string): Promise<TeamView | null> {
  const team = await prisma.team.findUnique({
    where: { id: teamId },
    select: {
      id: true,
      name: true,
      createdAt: true,
      members: {
        orderBy: [{ isLeader: "desc" }, { createdAt: "asc" }],
        select: { id: true, name: true, email: true, universityCode: true, phone: true, isLeader: true },
      },
    },
  });
  if (!team) return null;
  return { id: team.id, name: team.name, registeredAt: team.createdAt.toISOString(), members: team.members };
}

// Una fila por entregable requerido: la más reciente de cada título.
async function latestRequiredDeliverables(teamId: string) {
  const rows = await prisma.deliverable.findMany({
    where: { teamId, title: { in: DELIVERABLE_SLOTS.map((slot) => slot.title) } },
    orderBy: { updatedAt: "desc" },
  });
  return DELIVERABLE_SLOTS.map((slot) => ({ slot, row: rows.find((candidate) => candidate.title === slot.title) }));
}

/** RF-46: estado y observaciones del administrador por cada entregable requerido. */
export async function listDeliverableReviews(teamId: string): Promise<DeliverableReviewView[]> {
  const items = await latestRequiredDeliverables(teamId);
  return items.map(({ slot, row }) => ({
    title: slot.title,
    status: row?.status ?? "PENDIENTE",
    reviewStatus: row?.reviewStatus ?? "SIN_REVISAR",
    reviewNotes: row?.reviewNotes ?? null,
    reviewedAt: row?.reviewedAt?.toISOString() ?? null,
    uploadedAt: row?.uploadedAt?.toISOString() ?? null,
  }));
}

/** RF-42, RF-44, RF-45: resumen del inicio del portal. */
export async function getPortalSummary(teamId: string, deadline: Date | null, now: Date = new Date()): Promise<PortalSummary | null> {
  const [team, items, memberCount] = await Promise.all([
    prisma.team.findUnique({ where: { id: teamId }, select: { id: true, name: true, createdAt: true } }),
    latestRequiredDeliverables(teamId),
    prisma.user.count({ where: { teamId } }),
  ]);
  if (!team) return null;
  const uploaded = items.filter(({ row }) => row && row.status !== "PENDIENTE").length;
  return {
    team: { id: team.id, name: team.name, memberCount, registeredAt: team.createdAt.toISOString() },
    deliverables: {
      required: items.length,
      uploaded,
      pending: items.length - uploaded,
      valid: items.filter(({ row }) => row?.reviewStatus === "VALIDO").length,
      observed: items.filter(({ row }) => row?.reviewStatus === "OBSERVADO").length,
    },
    deadline: deadline?.toISOString() ?? null,
    isOpen: isWithinDeadline(now, deadline),
  };
}
