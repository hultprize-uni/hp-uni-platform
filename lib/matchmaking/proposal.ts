// Reglas puras de las propuestas de equipo (ADR 0003, fase 2).
import { z } from "zod";
import { teamNameSchema } from "../validations/team-schema.ts";
import { MAX_TEAM_SIZE, MIN_TEAM_SIZE } from "./team-formation.ts";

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
