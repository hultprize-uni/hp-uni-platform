"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { sendProposalAction, type SentProposal } from "@/lib/actions/admin/matchmaking";
import { firstName, RESPONSE_HOURS, sendProposalSchema, type SendProposalInput } from "@/lib/matchmaking/proposal";
import { hasUniMember, MIN_TEAM_SIZE, NEEDS_UNI_MESSAGE, type Individual } from "@/lib/matchmaking/team-formation";
import { BUTTON, FIELD } from "./ui";

type Props = {
  members: Individual[];
  origin: SendProposalInput["origin"];
  onClose: () => void;
  onSent: (result: SentProposal & { teamName: string }) => void;
};

/** Último paso antes de enviar: nombre del equipo y quién lo lidera. */
export function SendProposalDialog({ members, origin, onClose, onSent }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [leaderId, setLeaderId] = useState(members[0].userId);
  // Una sugerencia llega con un nombre ya escrito para poder enviarla con un solo clic.
  const [teamName, setTeamName] = useState(origin === "SUGERIDA" ? `Equipo de ${firstName(members[0].name)}` : "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!hasUniMember(members)) return setError(NEEDS_UNI_MESSAGE);
    const input = { teamName, leaderId, origin, userIds: members.map((member) => member.userId) };
    const parsed = sendProposalSchema.safeParse(input);
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setError(null);
    startTransition(async () => {
      try {
        const result = await sendProposalAction(parsed.data);
        if (!result.success || !result.data) return setError(result.message);
        onSent({ ...result.data, teamName: parsed.data.teamName });
      } catch {
        setError("No pudimos conectar con el servicio. Inténtalo de nuevo.");
      }
    });
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="send-proposal-title"
      onClose={onClose}
      onCancel={(event) => pending && event.preventDefault()}
      className="m-auto w-[calc(100%-2rem)] max-w-md overscroll-contain rounded-md border border-white/15 bg-(--hp-panel) p-0 text-left text-white shadow-2xl backdrop:bg-black/70"
    >
      <form onSubmit={submit} noValidate className="flex flex-col gap-5 p-5 sm:p-6">
        <div>
          <h2 id="send-proposal-title" className="text-xl font-semibold leading-snug">
            Enviar propuesta
          </h2>
          <p className="mt-1 text-sm leading-6 text-white/65">
            Cada persona recibirá un correo y tendrá {RESPONSE_HOURS} horas para responder. El equipo se forma con
            quienes acepten, si son al menos {MIN_TEAM_SIZE}.
          </p>
        </div>

        <div>
          <label htmlFor="new-team-name" className="mb-1.5 block text-sm font-semibold">
            Nombre del equipo
          </label>
          <input
            id="new-team-name"
            autoFocus
            autoComplete="off"
            maxLength={80}
            value={teamName}
            onChange={(event) => setTeamName(event.target.value)}
            className={FIELD}
          />
        </div>

        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold">¿Quién lo lidera?</legend>
          <div className="divide-y divide-white/10 rounded border border-white/10 bg-black/20">
            {members.map((member) => (
              <label key={member.userId} className="flex min-h-11 cursor-pointer items-center gap-3 px-3 py-2 text-sm">
                <input
                  type="radio"
                  name="leader"
                  checked={leaderId === member.userId}
                  onChange={() => setLeaderId(member.userId)}
                  className="size-4 shrink-0 accent-brand-pink"
                />
                <span className="min-w-0 break-words">{member.name}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {members.some((member) => member.accepted) && (
          <p className="text-sm leading-6 text-brand-yellow">
            Quien lidere recibirá una contraseña nueva cuando admitas el equipo, aunque ya tenga acceso.
          </p>
        )}

        {error && (
          <p role="alert" className="text-sm leading-6 text-[#ff9aa0]">
            {error}
          </p>
        )}

        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" disabled={pending} onClick={() => dialog.current?.close()} className={BUTTON.ghost}>
            Cancelar
          </button>
          <button type="submit" disabled={pending} aria-busy={pending} className={BUTTON.primary}>
            {pending ? "Enviando..." : "Enviar invitaciones"}
            {pending && <Loader2 aria-hidden="true" className="animate-spin motion-reduce:animate-none" />}
          </button>
        </div>
      </form>
    </dialog>
  );
}
