"use server";

// Envío y seguimiento de las propuestas de equipo (ADR 0003, fase 2).
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/auth/session";
import type { ActionResult } from "@/lib/actions/types";
import { isMailConfigured } from "@/lib/email/mailer";
import { UnavailableMemberError } from "@/lib/matchmaking/form-team";
import { sendInvitations } from "@/lib/matchmaking/notify";
import { sendProposalSchema } from "@/lib/matchmaking/proposal";
import { cancelProposal, createProposal, renewPendingInvitations } from "@/lib/matchmaking/proposal-store";
import { fail } from "./team-action-utils";

const NO_MAIL = "El envío de correo no está configurado, así que no se pueden mandar las invitaciones.";
const CLOSED = "Esta propuesta ya no está abierta. Revisa la lista actualizada.";
const proposalIdSchema = z.string().uuid();

export type SentProposal = { sent: number; failed: string[] };

export async function sendProposalAction(input: unknown): Promise<ActionResult<SentProposal>> {
  await requireRole("ADMIN");
  const parsed = sendProposalSchema.safeParse(input);
  if (!parsed.success) return { success: false, message: parsed.error.issues[0].message };
  if (!isMailConfigured()) return { success: false, message: NO_MAIL };
  try {
    const proposal = await createProposal(prisma, parsed.data);
    const failed = await sendInvitations(
      { ...proposal, teamName: parsed.data.teamName, origin: parsed.data.origin },
      proposal.invites,
    );
    revalidatePath("/admin", "layout");
    return {
      success: true,
      message: "Invitaciones enviadas.",
      data: { sent: proposal.invites.length - failed.length, failed },
    };
  } catch (error) {
    if (error instanceof UnavailableMemberError) {
      revalidatePath("/admin", "layout");
      return {
        success: false,
        message: "Alguna de estas personas ya no está disponible. Revisa la lista actualizada e inténtalo de nuevo.",
      };
    }
    return fail(error, "SEND_PROPOSAL_ERROR");
  }
}

export async function resendProposalAction(proposalId: unknown): Promise<ActionResult<SentProposal>> {
  await requireRole("ADMIN");
  const parsed = proposalIdSchema.safeParse(proposalId);
  if (!parsed.success) return { success: false, message: CLOSED };
  if (!isMailConfigured()) return { success: false, message: NO_MAIL };
  try {
    const proposal = await renewPendingInvitations(prisma, parsed.data);
    if (!proposal) return { success: false, message: CLOSED };
    const failed = await sendInvitations({ ...proposal, proposalId: parsed.data }, proposal.invites);
    revalidatePath("/admin", "layout");
    return {
      success: true,
      message: "Correos reenviados.",
      data: { sent: proposal.invites.length - failed.length, failed },
    };
  } catch (error) {
    return fail(error, "RESEND_PROPOSAL_ERROR");
  }
}

export async function cancelProposalAction(proposalId: unknown): Promise<ActionResult> {
  await requireRole("ADMIN");
  const parsed = proposalIdSchema.safeParse(proposalId);
  if (!parsed.success) return { success: false, message: CLOSED };
  try {
    const cancelled = await cancelProposal(prisma, parsed.data);
    revalidatePath("/admin", "layout");
    return cancelled ? { success: true, message: "Propuesta cancelada." } : { success: false, message: CLOSED };
  } catch (error) {
    return fail(error, "CANCEL_PROPOSAL_ERROR");
  }
}
