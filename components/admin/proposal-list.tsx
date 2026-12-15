"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ArrowRight, Mail } from "lucide-react";
import { cancelProposalAction, resendProposalAction } from "@/lib/actions/admin/matchmaking";
import { formatDeadline } from "@/lib/matchmaking/proposal";
import type { ProposalSummary } from "@/lib/queries/matchmaking";
import { Avatar } from "./avatar";
import { BUTTON, pillClass, SURFACE, type Tone } from "./ui";

const STATUS: Record<ProposalSummary["status"], { label: string; tone: Tone }> = {
  ENVIADA: { label: "Esperando respuestas", tone: "info" },
  CONFORMADA: { label: "Equipo formado", tone: "success" },
  CERRADA: { label: "No se formó", tone: "neutral" },
};

function answerPill(member: ProposalSummary["members"][number], open: boolean): { label: string; tone: Tone } {
  if (member.answer === "ACEPTADA") return { label: "Aceptó", tone: "success" };
  if (member.answer === "RECHAZADA") return { label: "No aceptó", tone: "danger" };
  if (open && !member.sent) return { label: "Correo no enviado", tone: "warning" };
  return { label: "Sin responder", tone: "neutral" };
}

/** Propuestas enviadas y lo que respondió cada persona. */
export function ProposalList({ proposals }: { proposals: ProposalSummary[] }) {
  if (!proposals.length) {
    return (
      <div className={`${SURFACE} mt-4 px-6 py-12 text-center`}>
        <Mail aria-hidden="true" className="mx-auto size-8 text-white/40" />
        <h2 className="mt-3 text-base font-semibold">Aún no has enviado propuestas</h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-white/65">
          Envía una desde las sugerencias o elige a las personas en la lista.
        </p>
      </div>
    );
  }
  return (
    <ul className="mt-4 grid gap-4 md:grid-cols-2">
      {proposals.map((proposal) => (
        <ProposalCard key={proposal.id} proposal={proposal} />
      ))}
    </ul>
  );
}

function ProposalCard({ proposal }: { proposal: ProposalSummary }) {
  const [confirming, setConfirming] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();
  const open = proposal.status === "ENVIADA";
  const status = STATUS[proposal.status];

  function run(action: () => Promise<{ ok: boolean; text: string }>) {
    setNotice(null);
    startTransition(async () => {
      try {
        setNotice(await action());
      } catch {
        setNotice({ ok: false, text: "No pudimos conectar con el servicio. Inténtalo de nuevo." });
      }
    });
  }

  const resend = () =>
    run(async () => {
      const result = await resendProposalAction(proposal.id);
      if (!result.success || !result.data) return { ok: false, text: result.message };
      const { failed } = result.data;
      return failed.length
        ? { ok: false, text: `No pudimos escribir a ${failed.join(", ")}.` }
        : { ok: true, text: "Correo reenviado a quienes no han respondido." };
    });

  const cancel = () =>
    run(async () => {
      const result = await cancelProposalAction(proposal.id);
      setConfirming(false);
      return { ok: result.success, text: result.message };
    });

  return (
    <li className={`${SURFACE} flex flex-col p-4`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="min-w-0 break-words text-base font-semibold">{proposal.teamName}</h2>
        <span className={pillClass(status.tone)}>{status.label}</span>
      </div>
      {proposal.completion && <p className="mt-1 text-xs text-white/55">Sumar una persona al equipo</p>}
      {open && <p className="mt-1 text-xs text-white/55">Vence el {formatDeadline(proposal.expiresAt)}</p>}
      <ul className="mt-3 space-y-2.5">
        {proposal.members.map((member) => {
          const answer = answerPill(member, open);
          return (
            <li key={member.userId} className="flex items-center gap-2.5">
              <Avatar name={member.name} className="size-8 text-[0.6875rem]" />
              <span className="min-w-0 flex-1 truncate text-sm">{member.name}</span>
              <span className={pillClass(answer.tone)}>{answer.label}</span>
            </li>
          );
        })}
      </ul>

      <p role="status" className={`text-sm leading-6 ${notice ? "mt-3" : ""} ${notice?.ok ? "text-(--hp-success)" : "text-[#ff9aa0]"}`}>
        {notice?.text}
      </p>

      {open && (
        <div className="mt-auto flex flex-wrap gap-2 pt-4">
          {confirming ? (
            <>
              <p className="w-full text-sm text-white/70">Los enlaces dejarán de funcionar. ¿Cancelar la propuesta?</p>
              <button type="button" disabled={pending} onClick={cancel} className={BUTTON.danger}>
                Sí, cancelar
              </button>
              <button type="button" disabled={pending} onClick={() => setConfirming(false)} className={BUTTON.ghost}>
                No
              </button>
            </>
          ) : (
            <>
              <button type="button" disabled={pending} onClick={resend} className={BUTTON.secondary}>
                <Mail aria-hidden="true" />
                Reenviar correo
              </button>
              <button type="button" disabled={pending} onClick={() => setConfirming(true)} className={BUTTON.ghost}>
                Cancelar propuesta
              </button>
            </>
          )}
        </div>
      )}
      {proposal.resultTeamId && (
        <div className="mt-auto pt-4">
          <Link href={`/admin/inscripciones/${proposal.resultTeamId}`} className={BUTTON.secondary}>
            Ver equipo
            <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      )}
    </li>
  );
}
