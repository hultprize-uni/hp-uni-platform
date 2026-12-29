"use client";

import { useState } from "react";
import { Check, Copy, KeyRound, Trash2, UserPlus } from "lucide-react";
import { createJudgeAction, removeJudgeAction, renewJudgeAccessAction, type JudgeAccess } from "@/app/admin/jurados/actions";
import type { StageBoard, StageJudge } from "@/lib/queries/jury-stages";
import { Avatar } from "../avatar";
import { BUTTON, FIELD, ICON_BUTTON, SURFACE } from "../ui";
import { AssignDialog } from "./assign-dialog";
import { FormFooter } from "./form-footer";
import { Modal } from "./modal";
import { useAction } from "./use-action";

const CHECK = "flex min-h-11 cursor-pointer items-center gap-3 text-sm";

/** Datos de acceso recién creados. La clave no se vuelve a mostrar, así que se ofrece copiarla. */
function AccessDetails({ access, email, onClose }: { access: JudgeAccess; email: string; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const text = `Portal: ${access.portalUrl}\nNombre: ${access.accessName}\nClave de jurado: ${access.password}`;
  return (
    <div>
      <dl className="divide-y divide-white/10 rounded border border-white/10 bg-black/20 text-sm">
        {[
          ["Nombre", access.accessName],
          ["Clave de jurado", access.password],
          ["Portal", access.portalUrl],
        ].map(([term, value]) => (
          <div key={term} className="px-4 py-3">
            <dt className="text-white/60">{term}</dt>
            <dd className="mt-0.5 select-all font-semibold [overflow-wrap:anywhere]">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-sm leading-6 text-white/70">
        {access.emailed ? `Enviamos estos datos a ${email}.` : "No se enviaron por correo: entrégalos tú."} La clave no se volverá a mostrar.
      </p>
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true), () => setCopied(false))}
          className={BUTTON.secondary}
        >
          {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          <span aria-live="polite">{copied ? "Copiado" : "Copiar"}</span>
        </button>
        <button type="button" onClick={onClose} className={BUTTON.primary}>
          Listo
        </button>
      </div>
    </div>
  );
}

function NewJudgeDialog({ onClose }: { onClose: () => void }) {
  const [created, setCreated] = useState<{ access: JudgeAccess; email: string } | null>(null);
  const { error, pending, run } = useAction();
  if (created)
    return (
      <Modal title="Jurado creado" onClose={onClose}>
        <AccessDetails {...created} onClose={onClose} />
      </Modal>
    );
  return (
    <Modal title="Nuevo jurado" description="Ingresará con su primer nombre y su clave." busy={pending} onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const email = String(form.get("email"));
          run(
            () =>
              createJudgeAction({ name: form.get("name"), email, password: form.get("password"), sendEmail: form.get("sendEmail") === "on" }),
            (result) => (result.data ? setCreated({ access: result.data, email }) : onClose()),
          );
        }}
        className="space-y-4"
      >
        <label className="block text-sm font-semibold">
          Nombre y apellido
          <input name="name" required maxLength={120} autoComplete="off" className={`${FIELD} mt-1.5 font-normal`} />
        </label>
        <label className="block text-sm font-semibold">
          Correo
          <input name="email" type="email" required maxLength={254} autoComplete="off" className={`${FIELD} mt-1.5 font-normal`} />
        </label>
        <label className="block text-sm font-semibold">
          Clave <span className="font-normal text-white/60">(opcional)</span>
          <input name="password" minLength={8} maxLength={128} autoComplete="off" className={`${FIELD} mt-1.5 font-normal`} aria-describedby="clave-ayuda" />
          <span id="clave-ayuda" className="mt-1.5 block font-normal leading-6 text-white/60">
            Si la dejas vacía, generamos una distinta para cada jurado.
          </span>
        </label>
        <label className={CHECK}>
          <input type="checkbox" name="sendEmail" defaultChecked className="size-4 accent-brand-pink" />
          Enviarle los datos por correo
        </label>
        <FormFooter error={error} pending={pending} label="Crear jurado" />
      </form>
    </Modal>
  );
}

function RenewDialog({ judge, onClose }: { judge: StageJudge; onClose: () => void }) {
  const [access, setAccess] = useState<JudgeAccess | null>(null);
  const { error, pending, run } = useAction();
  return (
    <Modal title={access ? "Clave renovada" : `¿Renovar la clave de ${judge.name}?`} busy={pending} onClose={onClose}>
      {access ? (
        <AccessDetails access={access} email={judge.email} onClose={onClose} />
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            const sendEmail = new FormData(event.currentTarget).get("sendEmail") === "on";
            run(() => renewJudgeAccessAction({ judgeId: judge.id, sendEmail }), (result) => setAccess(result.data ?? null));
          }}
        >
          <p className="text-sm leading-6 text-white/75">La clave actual dejará de funcionar. Sus calificaciones se conservan.</p>
          <label className={`${CHECK} mt-3`}>
            <input type="checkbox" name="sendEmail" defaultChecked className="size-4 accent-brand-pink" />
            <span className="[overflow-wrap:anywhere]">Enviarla a {judge.email}</span>
          </label>
          <FormFooter error={error} pending={pending} label="Renovar clave" />
        </form>
      )}
    </Modal>
  );
}

function RemoveDialog({ judge, onClose }: { judge: StageJudge; onClose: () => void }) {
  const { error, pending, run } = useAction();
  return (
    <Modal title={`¿Quitar a ${judge.name}?`} busy={pending} onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          run(() => removeJudgeAction(judge.id), onClose);
        }}
      >
        <p className="text-sm leading-6 text-white/75">Se elimina su cuenta y se liberan sus equipos. Esta acción no se puede deshacer.</p>
        <FormFooter error={error} pending={pending} danger label="Quitar jurado" />
      </form>
    </Modal>
  );
}

type Dialog = { kind: "new" } | { kind: "assign" | "renew" | "remove"; judge: StageJudge };

/** Cuentas del jurado con su reparto y avance en la etapa. */
export function JudgesSection({ board }: { board: StageBoard }) {
  const { judges, status, teamIds } = board;
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const close = () => setDialog(null);
  const canAssign = status !== "CERRADA" && teamIds.length > 0;

  return (
    <section aria-labelledby="jurados" className="mt-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="jurados" className="text-xl font-semibold">
          Jurados
        </h2>
        <button type="button" onClick={() => setDialog({ kind: "new" })} className={BUTTON.secondary}>
          <UserPlus aria-hidden="true" />
          Nuevo jurado
        </button>
      </div>

      {judges.length === 0 ? (
        <p role="status" className={`${SURFACE} mt-4 px-5 py-8 text-center text-sm text-white/70`}>
          Todavía no hay jurados. Crea la primera cuenta para repartir los equipos.
        </p>
      ) : (
        <ul className={`${SURFACE} mt-4 divide-y divide-white/10`}>
          {judges.map((judge) => (
            <li key={judge.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3.5 sm:px-5">
              <Avatar name={judge.name} />
              <div className="min-w-0 flex-1 basis-48">
                <p className="text-sm font-semibold [overflow-wrap:anywhere]">{judge.name}</p>
                <p className="mt-0.5 text-xs leading-5 text-white/60 [overflow-wrap:anywhere]">
                  Ingresa como {judge.accessName}, {judge.email}
                </p>
              </div>
              <p className="text-sm tabular-nums text-white/75 max-sm:order-last max-sm:w-full">
                {judge.teamIds.length === 0 ? "Sin equipos" : `${judge.submitted} de ${judge.teamIds.length} enviadas`}
              </p>
              <div className="flex items-center">
                {canAssign && (
                  <button type="button" onClick={() => setDialog({ kind: "assign", judge })} className={`${BUTTON.ghost} px-3!`}>
                    Equipos
                    <span className="sr-only"> de {judge.name}</span>
                  </button>
                )}
                <button type="button" title="Renovar clave" aria-label={`Renovar la clave de ${judge.name}`} onClick={() => setDialog({ kind: "renew", judge })} className={ICON_BUTTON}>
                  <KeyRound aria-hidden="true" />
                </button>
                <button
                  type="button"
                  title={judge.hasEvaluations ? "Ya tiene calificaciones" : "Quitar jurado"}
                  aria-label={`Quitar a ${judge.name}`}
                  disabled={judge.hasEvaluations}
                  onClick={() => setDialog({ kind: "remove", judge })}
                  className={ICON_BUTTON}
                >
                  <Trash2 aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {dialog?.kind === "new" && <NewJudgeDialog onClose={close} />}
      {dialog?.kind === "assign" && <AssignDialog board={board} initialJudgeIds={[dialog.judge.id]} onClose={close} />}
      {dialog?.kind === "renew" && <RenewDialog judge={dialog.judge} onClose={close} />}
      {dialog?.kind === "remove" && <RemoveDialog judge={dialog.judge} onClose={close} />}
    </section>
  );
}
