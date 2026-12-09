"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Mail, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { TeamStatusValue } from "@/lib/admin/team-review";
import { acceptTeamAction, resendCredentialsAction } from "@/lib/actions/admin/teams";
import { rejectTeamAction } from "@/lib/actions/admin/team-reject";
import { DecisionDialog } from "./decision-dialog";
import { acceptClass, secondaryClass } from "./review-styles";

type Intent = "accept" | "reject" | "resend";
type Result = { success: boolean; message: string };

type Props = {
  teamId: string;
  teamName: string;
  status: TeamStatusValue;
  /** Correos que recibirían las credenciales; se listan en la confirmación cuando se conocen. */
  recipients?: string[];
  compact?: boolean;
  /** En la vista de detalle se ofrece además reenviar las credenciales. */
  showResend?: boolean;
};

const ACTIONS: Record<Intent, (input: unknown) => Promise<Result>> = {
  accept: acceptTeamAction,
  reject: rejectTeamAction,
  resend: resendCredentialsAction,
};

export function ReviewActions({ teamId, teamName, status, recipients = [], compact = false, showResend = false }: Props) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [intent, setIntent] = useState<Intent | null>(null);
  const [running, setRunning] = useState<Intent | null>(null);
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<Result | null>(null);

  function ask(next: Intent) {
    setFeedback(null);
    setIntent(next);
    dialog.current?.showModal();
  }

  function confirm() {
    const chosen = intent;
    dialog.current?.close();
    if (!chosen) return;
    setRunning(chosen);
    startTransition(async () => {
      try {
        const result = await ACTIONS[chosen]({ teamId });
        setFeedback(result);
        if (result.success) router.refresh();
      } catch {
        setFeedback({ success: false, message: "No pudimos conectar con el servicio. Inténtalo de nuevo." });
      } finally {
        setRunning(null);
      }
    });
  }

  const sending = pending && (running === "accept" || running === "resend");
  const label = (text: string, busyText: string, forIntent: Intent) => (pending && running === forIntent ? busyText : text);

  return (
    <div className="flex flex-col items-start gap-2">
      <div className="flex flex-wrap gap-2">
        {status !== "ACEPTADA" && (
          <Button type="button" disabled={pending} aria-busy={sending} onClick={() => ask("accept")} className={acceptClass(compact)}>
            {status === "RECHAZADA" ? <RotateCcw aria-hidden="true" /> : <Check aria-hidden="true" />}
            {label(status === "RECHAZADA" ? "Volver a aceptar" : "Aceptar", "Enviando credenciales...", "accept")}
          </Button>
        )}
        {status !== "RECHAZADA" && (
          <Button type="button" variant="outline" disabled={pending} onClick={() => ask("reject")} className={secondaryClass(compact)}>
            <X aria-hidden="true" />
            {label("Rechazar", "Rechazando...", "reject")}
          </Button>
        )}
        {showResend && status === "ACEPTADA" && (
          <Button type="button" variant="outline" disabled={pending} aria-busy={sending} onClick={() => ask("resend")} className={secondaryClass(compact)}>
            <Mail aria-hidden="true" />
            {label("Reenviar credenciales", "Enviando...", "resend")}
          </Button>
        )}
      </div>

      <p
        role="status"
        aria-live="polite"
        className={feedback ? `max-w-xs text-sm ${feedback.success ? "text-brand-cyan" : "text-destructive"}` : "sr-only"}
      >
        {feedback?.message}
      </p>

      <DecisionDialog
        dialogRef={dialog}
        onClose={() => setIntent(null)}
        onConfirm={confirm}
        tone={intent === "reject" ? "danger" : "primary"}
        title={
          intent === "reject"
            ? `¿Estás seguro de rechazar a ${teamName}?`
            : intent === "resend"
              ? `¿Reenviar las credenciales de ${teamName}?`
              : `¿Aceptar a ${teamName}?`
        }
        confirmLabel={intent === "reject" ? "Sí, rechazar" : intent === "resend" ? "Reenviar" : "Aceptar y enviar"}
      >
        {intent === "reject" ? (
          <p>
            La postulación pasará a estado rechazado. No se pierde ningún dato y se puede volver a aceptar cuando se
            desee.
          </p>
        ) : (
          <>
            <p>
              {intent === "resend"
                ? "Cada integrante recibirá una contraseña temporal nueva; las enviadas antes dejarán de funcionar."
                : "Cada integrante recibirá por correo su usuario, una contraseña temporal y el enlace del portal."}
            </p>
            {recipients.length > 0 && (
              <ul className="space-y-1 break-all rounded-md border border-white/10 bg-white/[0.03] p-3 text-white/85">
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
