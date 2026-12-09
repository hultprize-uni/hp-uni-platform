"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Mail, RotateCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RejectDialog } from "./reject-dialog";
import { ACCEPT_CLASS, SECONDARY_CLASS } from "./review-styles";
import type { TeamStatusValue } from "@/lib/admin/team-review";
import { acceptTeamAction, resendCredentialsAction } from "@/lib/actions/admin/teams";
import { rejectTeamAction } from "@/lib/actions/admin/team-reject";

type Props = {
  teamId: string;
  teamName: string;
  status: TeamStatusValue;
  /** En la vista de detalle se ofrece además reenviar las credenciales. */
  showResend?: boolean;
};

export function ReviewActions({ teamId, teamName, status, showResend = false }: Props) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  function run(action: (input: unknown) => Promise<{ success: boolean; message: string }>) {
    setFeedback(null);
    startTransition(async () => {
      try {
        const result = await action({ teamId });
        setFeedback({ ok: result.success, message: result.message });
        if (result.success) router.refresh();
      } catch {
        setFeedback({ ok: false, message: "No pudimos conectar con el servicio. Inténtalo de nuevo." });
      }
    });
  }

  function confirmReject() {
    dialog.current?.close();
    run(rejectTeamAction);
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <div className="flex flex-wrap gap-2">
        {status !== "ACEPTADA" && (
          <Button type="button" disabled={pending} onClick={() => run(acceptTeamAction)} className={ACCEPT_CLASS}>
            {status === "RECHAZADA" ? <RotateCcw aria-hidden="true" /> : <Check aria-hidden="true" />}
            {pending ? "Procesando..." : status === "RECHAZADA" ? "Volver a aceptar" : "Aceptar"}
          </Button>
        )}
        {status !== "RECHAZADA" && (
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => dialog.current?.showModal()}
            className={SECONDARY_CLASS}
          >
            <X aria-hidden="true" />
            Rechazar
          </Button>
        )}
        {showResend && status === "ACEPTADA" && (
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => run(resendCredentialsAction)}
            className={SECONDARY_CLASS}
          >
            <Mail aria-hidden="true" />
            {pending ? "Enviando..." : "Reenviar credenciales"}
          </Button>
        )}
      </div>

      <p
        role="status"
        aria-live="polite"
        className={feedback ? `max-w-sm text-sm ${feedback.ok ? "text-brand-cyan" : "text-destructive"}` : "sr-only"}
      >
        {feedback?.message}
      </p>

      <RejectDialog dialogRef={dialog} teamName={teamName} onConfirm={confirmReject} />
    </div>
  );
}
