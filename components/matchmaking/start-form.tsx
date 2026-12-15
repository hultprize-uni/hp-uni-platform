"use client";

import { useState, useTransition } from "react";
import { Loader2, MailCheck } from "lucide-react";
import { requestStartLinkAction } from "@/lib/actions/matchmaking-self-service";
import { startRequestSchema } from "@/lib/matchmaking/proposal";
import { BUTTON, FIELD } from "@/components/admin/ui";
import { Message } from "./public-shell";

/** Primer paso: pedir el enlace en el correo con el que la persona se inscribió. */
export function StartForm() {
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = startRequestSchema.safeParse({ email });
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setError(null);
    startTransition(async () => {
      try {
        const result = await requestStartLinkAction(parsed.data);
        if (!result.success) return setError(result.message);
        setSentTo(parsed.data.email);
      } catch {
        setError("No pudimos conectar. Revisa tu internet e inténtalo de nuevo.");
      }
    });
  }

  if (sentTo) {
    return (
      <Message icon={MailCheck} tone="success" title="Revisa tu correo">
        Si {sentTo} tiene una inscripción individual sin equipo, en unos minutos te llegará un enlace. Mira también en
        spam.
      </Message>
    );
  }

  return (
    <>
      <h1 className="text-balance text-3xl font-bold leading-tight">Armen su equipo</h1>
      <p className="mt-3 leading-7 text-white/70">
        Para quienes se inscribieron por su cuenta y ya encontraron compañeros. Te enviamos un enlace para invitarlos.
      </p>
      <form onSubmit={submit} noValidate className="mt-6 flex flex-col gap-4">
        <div>
          <label htmlFor="start-email" className="mb-1.5 block text-sm font-semibold">
            El correo con el que te inscribiste
          </label>
          <input
            id="start-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? "start-error" : undefined}
            className={`${FIELD} h-12`}
          />
          {error && (
            <p id="start-error" role="alert" className="mt-1.5 text-sm leading-6 text-[#ff9aa0]">
              {error}
            </p>
          )}
        </div>
        <button type="submit" disabled={pending} aria-busy={pending} className={`${BUTTON.primary} min-h-12 text-base`}>
          {pending ? "Enviando..." : "Enviarme el enlace"}
          {pending && <Loader2 aria-hidden="true" className="animate-spin motion-reduce:animate-none" />}
        </button>
      </form>
    </>
  );
}
