// Reglas puras de las propuestas de equipo (ADR 0003, fase 2).
import { z } from "zod";
import { teamNameSchema } from "../validations/team-schema.ts";
import { MAX_TEAM_SIZE, MIN_TEAM_SIZE } from "./team-formation.ts";

/** Último día para que las personas inscritas por su cuenta armen su equipo; después, lo forma la organización. */
export const SELF_TEAM_DEADLINE = { iso: "2027-01-12T23:59:59-05:00", label: "12 de enero" };
export const canSelfFormTeam = (now = new Date()) => now.getTime() <= Date.parse(SELF_TEAM_DEADLINE.iso);

export const RESPONSE_HOURS = 72;

export type MatchAnswer = "PENDIENTE" | "ACEPTADA" | "RECHAZADA";

export type ProposalOutcome = "ESPERAR" | "FORMAR" | "CERRAR";

/**
 * Se espera mientras falten respuestas y todavía se pueda llegar al mínimo. Al responder todos, o al vencer el
 * plazo, el equipo se forma con quienes aceptaron.
 */
export function proposalOutcome(answers: MatchAnswer[], expired: boolean): ProposalOutcome {
  const accepted = answers.filter((answer) => answer === "ACEPTADA").length;
  const pending = expired ? 0 : answers.filter((answer) => answer === "PENDIENTE").length;
  if (accepted + pending < MIN_TEAM_SIZE) return "CERRAR";
  return pending ? "ESPERAR" : "FORMAR";
}

/** Sumar una persona a un equipo existente exige el sí de las dos partes: quien entra y quien lidera. */
export function joinOutcome(answers: MatchAnswer[], expired: boolean): ProposalOutcome {
  if (answers.includes("RECHAZADA")) return "CERRAR";
  if (answers.every((answer) => answer === "ACEPTADA")) return "FORMAR";
  return expired ? "CERRAR" : "ESPERAR";
}

/**
 * Qué se le está pidiendo a quien recibe la invitación: aceptar un grupo sugerido o acordado, unirse a un equipo
 * que ya existe, o recibir a alguien en el suyo.
 */
export type InvitationKind = "SUGERIDA" | "ACORDADA" | "UNIRSE" | "SUMAR";

export function invitationKind(
  proposal: { origin: "SUGERIDA" | "ACORDADA"; targetTeamId: string | null },
  isLeader: boolean,
): InvitationKind {
  if (!proposal.targetTeamId) return proposal.origin;
  return isLeader ? "SUMAR" : "UNIRSE";
}

export const joinProposalSchema = z.object({ teamId: z.string().uuid(), userId: z.string().uuid() });

const email = z.string().trim().toLowerCase().email("Escribe un correo válido");

export const startRequestSchema = z.object({ email });

export const sendProposalSchema = z
  .object({
    teamName: teamNameSchema,
    userIds: z
      .array(z.string().uuid())
      .min(MIN_TEAM_SIZE, `Elige al menos ${MIN_TEAM_SIZE} personas`)
      .max(MAX_TEAM_SIZE, `Un equipo admite hasta ${MAX_TEAM_SIZE} personas`),
    leaderId: z.string().uuid("Elige quién lidera el equipo"),
    origin: z.enum(["SUGERIDA", "ACORDADA"]),
  })
  .refine((data) => new Set(data.userIds).size === data.userIds.length, {
    message: "Hay una persona repetida",
    path: ["userIds"],
  })
  .refine((data) => data.userIds.includes(data.leaderId), {
    message: "Elige como líder a una de las personas del equipo",
    path: ["leaderId"],
  });

export type SendProposalInput = z.infer<typeof sendProposalSchema>;

/** Token de 32 bytes en base64url, el formato que genera el servidor. */
export const invitationTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/);

/** Equipo que una persona arma por su cuenta: el nombre y los correos de quienes quiere sumar. */
export const agreedTeamSchema = z.object({
  token: invitationTokenSchema,
  teamName: teamNameSchema,
  emails: z
    .array(email)
    .min(MIN_TEAM_SIZE - 1, "Agrega el correo de al menos una persona")
    .max(MAX_TEAM_SIZE - 1, `Un equipo admite hasta ${MAX_TEAM_SIZE} personas`)
    .refine((list) => new Set(list).size === list.length, "Hay un correo repetido"),
});

export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? "";
}

const DEADLINE = new Intl.DateTimeFormat("es-PE", {
  weekday: "long",
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "America/Lima",
});

export function formatDeadline(date: Date | string): string {
  return DEADLINE.format(new Date(date));
}
