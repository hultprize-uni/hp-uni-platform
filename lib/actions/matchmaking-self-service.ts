"use server";

// Equipos armados por los propios participantes (ADR 0003, fase 3). No hay sesión: primero se envía un enlace al
// correo de la persona y solo con ese enlace puede invitar a otras.
import { after } from "next/server";
import { prisma } from "@/lib/prisma";
import type { ActionResult } from "@/lib/actions/types";
import { isMailConfigured } from "@/lib/email/mailer";
import { sendInvitations, sendStartLink } from "@/lib/matchmaking/notify";
import { agreedTeamSchema, startRequestSchema } from "@/lib/matchmaking/proposal";
import { createAgreedProposal, createStartLink } from "@/lib/matchmaking/proposal-store";
import { NEEDS_UNI_MESSAGE } from "@/lib/matchmaking/team-formation";

const NO_MAIL = "Ahora mismo no podemos enviar correos. Escríbenos y armamos tu equipo.";
const FAILED = "No pudimos completar la solicitud. Inténtalo de nuevo.";

/** Responde igual exista o no el correo, para no revelar quién está inscrito. */
export async function requestStartLinkAction(input: unknown): Promise<ActionResult> {
  const parsed = startRequestSchema.safeParse(input);
  if (!parsed.success) return { success: false, message: parsed.error.issues[0].message };
  if (!isMailConfigured()) return { success: false, message: NO_MAIL };
  try {
    const link = await createStartLink(prisma, parsed.data.email);
    if (link) after(() => sendStartLink(link));
    return { success: true, message: "Revisa tu correo." };
  } catch (error) {
    // Solo se registra la etiqueta: el error puede contener datos personales.
    console.error("[MATCH_START_ERROR]", error instanceof Error ? error.name : "error");
    return { success: false, message: FAILED };
  }
}

export async function createAgreedTeamAction(input: unknown): Promise<ActionResult<{ failed: string[] }>> {
  const parsed = agreedTeamSchema.safeParse(input);
  if (!parsed.success) return { success: false, message: parsed.error.issues[0].message };
  if (!isMailConfigured()) return { success: false, message: NO_MAIL };
  try {
    const result = await createAgreedProposal(prisma, parsed.data);
    if (result.status === "ENLACE_NO_VALIDO") {
      return { success: false, message: "Este enlace ya no sirve. Pide uno nuevo." };
    }
    if (result.status === "SIN_UNI") return { success: false, message: NEEDS_UNI_MESSAGE };
    if (result.status === "NO_DISPONIBLES") {
      return {
        success: false,
        message: `No podemos invitar a ${result.emails.join(", ")}. Cada persona debe haberse inscrito de forma individual y no estar en otro equipo ni con una invitación pendiente.`,
      };
    }
    const failed = await sendInvitations(result.proposalId, result.invites);
    return { success: true, message: "Invitaciones enviadas.", data: { failed } };
  } catch (error) {
    console.error("[MATCH_AGREED_ERROR]", error instanceof Error ? error.name : "error");
    return { success: false, message: FAILED };
  }
}
