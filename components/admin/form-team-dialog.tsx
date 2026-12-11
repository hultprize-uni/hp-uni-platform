"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { formTeamAction } from "@/lib/actions/admin/matchmaking";
import { formTeamSchema, type Individual } from "@/lib/matchmaking/team-formation";
import { BUTTON, FIELD } from "./ui";

type Props = {
  members: Individual[];
  onClose: () => void;
  onCreated: (team: { teamId: string; teamName: string }) => void;
};

/** Último paso: nombre del equipo, quién lo lidera y la conformidad de todos. */
export function FormTeamDialog({ members, onClose, onCreated }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [teamName, setTeamName] = useState("");
  const [leaderId, setLeaderId] = useState(members[0].userId);
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const input = { teamName, leaderId, consent, userIds: members.map((member) => member.userId) };
    const parsed = formTeamSchema.safeParse(input);
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setError(null);
    startTransition(async () => {
      try {
        const result = await formTeamAction(parsed.data);
        if (!result.success || !result.data) return setError(result.message);
        onCreated({ teamId: result.data.teamId, teamName: parsed.data.teamName });
      } catch {
        setError("No pudimos conectar con el servicio. Inténtalo de nuevo.");
      }
    });
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="form-team-title"
      onClose={onClose}
      onCancel={(event) => pending && event.preventDefault()}
      className="m-auto w-[calc(100%-2rem)] max-w-md overscroll-contain rounded-md border border-white/15 bg-(--hp-panel) p-0 text-left text-white shadow-2xl backdrop:bg-black/70"
    >
      <form onSubmit={submit} noValidate className="flex flex-col gap-5 p-5 sm:p-6">
        <div>
          <h2 id="form-team-title" className="text-xl font-semibold leading-snug">
            Crear equipo
          </h2>
          <p className="mt-1 text-sm leading-6 text-white/65">
            Quedará pendiente: las credenciales se envían cuando lo admitas en Inscripciones.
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

        <label className="flex cursor-pointer items-start gap-3 text-sm leading-6">
          <input
            type="checkbox"
            checked={consent}
            onChange={(event) => setConsent(event.target.checked)}
            className="mt-1 size-4 shrink-0 accent-brand-pink"
          />
          <span>Confirmo que todas estas personas están de acuerdo en formar el equipo.</span>
        </label>

        {members.some((member) => member.accepted) && (
          <p className="text-sm leading-6 text-brand-yellow">
            Quienes ya tienen acceso recibirán una contraseña nueva al admitir el equipo.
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
            {pending ? "Creando..." : "Crear equipo"}
            {pending && <Loader2 aria-hidden="true" className="animate-spin motion-reduce:animate-none" />}
          </button>
        </div>
      </form>
    </dialog>
  );
}
