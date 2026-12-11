"use client";

import { useState, useTransition } from "react";
import { Check, Loader2 } from "lucide-react";
import { respondProposalAction } from "@/lib/actions/matchmaking-response";

type Answer = "ACEPTADA" | "RECHAZADA";

const BASE =
  "inline-flex min-h-12 w-full items-center justify-center gap-2 rounded px-5 text-base font-semibold transition-colors disabled:pointer-events-none disabled:opacity-60";

/** Responder requiere pulsar un botón: abrir el enlace no registra nada. */
export function ResponseButtons({ token, acceptLabel }: { token: string; acceptLabel: string }) {
  const [sending, setSending] = useState<Answer | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function respond(answer: Answer) {
    setSending(answer);
    setError(null);
    startTransition(async () => {
      try {
        const result = await respondProposalAction({ token, answer });
        if (!result.success) setError(result.message);
      } catch {
        setError("No pudimos conectar. Revisa tu internet e inténtalo de nuevo.");
      }
    });
  }

  const spinner = (answer: Answer) =>
    pending && sending === answer ? (
      <Loader2 aria-hidden="true" className="size-5 animate-spin motion-reduce:animate-none" />
    ) : null;

  return (
    <div className="flex flex-col gap-3">
      <button type="button" disabled={pending} onClick={() => respond("ACEPTADA")} className={`${BASE} bg-brand-pink text-brand-ink hover:bg-brand-pink-2`}>
        {spinner("ACEPTADA") ?? <Check aria-hidden="true" className="size-5" />}
        {acceptLabel}
      </button>
      <button type="button" disabled={pending} onClick={() => respond("RECHAZADA")} className={`${BASE} border border-white/20 text-white hover:border-white/45`}>
        {spinner("RECHAZADA")}
        No, gracias
      </button>
      {error && (
        <p role="alert" className="text-center text-sm leading-6 text-[#ff9aa0]">
          {error}
        </p>
      )}
    </div>
  );
}
