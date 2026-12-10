"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Eye, Loader2, Mail, RotateCcw, X } from "lucide-react";
import type { TeamStatusValue } from "@/lib/admin/team-review";
import { acceptTeamAction, resendCredentialsAction } from "@/lib/actions/admin/teams";
import { rejectTeamAction } from "@/lib/actions/admin/team-reject";
import { DecisionDialog } from "./decision-dialog";
import { useShowOutcome } from "./outcome-dialog";
import { BUTTON } from "./ui";

type Intent = "accept" | "reject" | "resend";
type Result = { success: boolean; message: string };

type Props = {
  teamId: string;
  teamName: string;
  status: TeamStatusValue;
  /** Correos que recibirían las credenciales; se listan en la confirmación cuando se conocen. */
  recipients?: string[];
  /** Dentro de la lista solo se ofrece la decisión que corresponde al estado, junto al acceso al detalle. */
  inRow?: boolean;
  /** En la vista de detalle se ofrece además reenviar las credenciales. */
  showResend?: boolean;
};

const ACTIONS: Record<Intent, (input: unknown) => Promise<Result>> = {
  accept: acceptTeamAction,
  reject: rejectTeamAction,
  resend: resendCredentialsAction,
};

export function ReviewActions({ teamId, teamName, status, recipients = [], inRow = false, showResend = false }: Props) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [intent, setIntent] = useState<Intent | null>(null);
  const [running, setRunning] = useState<Intent | null>(null);
  const [pending, startTransition] = useTransition();
  const showOutcome = useShowOutcome();

  function ask(next: Intent) {
    setIntent(next);
    dialog.current?.showModal();
  }

  function confirm() {
    const chosen = intent;
    dialog.current?.close();
    if (chosen) run(chosen);
  }

  function run(chosen: Intent) {
    const outcome = { intent: chosen, teamName, recipients };
    const failed = (message: string) => showOutcome({ ...outcome, state: "error", message, onRetry: () => run(chosen) });
    setRunning(chosen);
    // Fuera de la transición para que el aviso de envío aparezca de inmediato.
    showOutcome({ ...outcome, state: "sending" });
    startTransition(async () => {
      try {
        const result = await ACTIONS[chosen]({ teamId });
        if (!result.success) return failed(result.message);
        showOutcome({ ...outcome, state: "success", detailHref: inRow ? `/admin/inscripciones/${teamId}` : undefined });
        router.refresh();
      } catch {
        failed("No pudimos conectar con el servicio. Inténtalo de nuevo.");
      } finally {
        setRunning(null);
      }
    });
  }

  const busy = (forIntent: Intent) => pending && running === forIntent;
  const spinner = <Loader2 aria-hidden="true" className="animate-spin motion-reduce:animate-none" />;
  const showReject = status === "PENDIENTE" || (!inRow && status === "ACEPTADA");

  return (
    <div className={`flex flex-col ${inRow ? "items-end" : "items-start sm:items-end"}`}>
      <div className={`flex justify-end gap-2 ${inRow ? "[&>*]:px-3" : "flex-wrap"}`}>
        {showReject && (
          <button type="button" disabled={pending} onClick={() => ask("reject")} aria-label={`Rechazar a ${teamName}`} className={BUTTON.secondary}>
            {busy("reject") ? "Rechazando..." : "Rechazar"}
            {busy("reject") ? spinner : <X aria-hidden="true" />}
          </button>
        )}
        {status === "PENDIENTE" && (
          <button type="button" disabled={pending} aria-busy={busy("accept")} onClick={() => ask("accept")} aria-label={`Admitir a ${teamName}`} className={BUTTON.primary}>
            {busy("accept") ? "Enviando..." : "Admitir"}
            {busy("accept") ? spinner : <Check aria-hidden="true" />}
          </button>
        )}
        {status === "RECHAZADA" && (
          <button type="button" disabled={pending} aria-busy={busy("accept")} onClick={() => ask("accept")} className={inRow ? BUTTON.ghost : BUTTON.primary}>
            {busy("accept") ? "Enviando..." : "Volver a admitir"}
            {busy("accept") ? spinner : <RotateCcw aria-hidden="true" />}
          </button>
        )}
        {inRow && status === "ACEPTADA" && (
          <Link href={`/admin/inscripciones/${teamId}`} aria-label={`Ver el detalle de ${teamName}`} className={BUTTON.ghost}>
            Ver detalle
            <Eye aria-hidden="true" />
          </Link>
        )}
        {showResend && status === "ACEPTADA" && (
          <button type="button" disabled={pending} aria-busy={busy("resend")} onClick={() => ask("resend")} className={BUTTON.secondary}>
            {busy("resend") ? "Enviando..." : "Reenviar credenciales"}
            {busy("resend") ? spinner : <Mail aria-hidden="true" />}
          </button>
        )}
      </div>

      <DecisionDialog
        dialogRef={dialog}
        onClose={() => setIntent(null)}
        onConfirm={confirm}
        tone={intent === "reject" ? "danger" : "primary"}
        title={
          intent === "reject"
            ? `¿Rechazar a ${teamName}?`
            : intent === "resend"
              ? `¿Reenviar las credenciales de ${teamName}?`
              : `¿Admitir a ${teamName}?`
        }
        confirmLabel={intent === "reject" ? "Rechazar postulación" : intent === "resend" ? "Reenviar credenciales" : "Admitir y enviar correo"}
      >
        {intent === "reject" ? (
          <p>
            {status === "ACEPTADA"
              ? "El equipo dejará de participar en el concurso."
              : "El equipo no recibirá credenciales ni el enlace al grupo de WhatsApp."}{" "}
            Podrás volver a admitirlo desde el filtro Rechazados.
          </p>
        ) : (
          <>
            <p>
              {intent === "resend"
                ? "Cada integrante recibirá una contraseña temporal nueva; las enviadas antes dejarán de funcionar."
                : "Cada integrante recibirá por correo su usuario, una contraseña temporal y el enlace del portal."}
            </p>
            {recipients.length > 0 && (
              <ul className="space-y-1 break-all rounded border border-white/10 bg-black/20 p-3 text-white/85">
                {recipients.map((email) => (
                  <li key={email}>{email}</li>
                ))}
              </ul>
            )}
            <p>Los correos no se pueden retirar una vez enviados.</p>
          </>
        )}
      </DecisionDialog>
    </div>
  );
}
