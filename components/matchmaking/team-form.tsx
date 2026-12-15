"use client";

import { useState, useTransition } from "react";
import { CircleCheck, Loader2, Plus, X } from "lucide-react";
import { createAgreedTeamAction } from "@/lib/actions/matchmaking-self-service";
import { agreedTeamSchema } from "@/lib/matchmaking/proposal";
import { MAX_TEAM_SIZE } from "@/lib/matchmaking/team-formation";
import { BUTTON, FIELD } from "@/components/admin/ui";
import { Message } from "./public-shell";

/** Segundo paso: nombre del equipo y correos de quienes la persona quiere sumar. */
export function TeamForm({ token, name }: { token: string; name: string }) {
  const [teamName, setTeamName] = useState("");
  const [emails, setEmails] = useState([""]);
  const [failed, setFailed] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const setEmail = (index: number, value: string) => setEmails((list) => list.with(index, value));

  function submit(event: React.FormEvent) {
    event.preventDefault();
    const parsed = agreedTeamSchema.safeParse({ token, teamName, emails: emails.filter((value) => value.trim()) });
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setError(null);
    startTransition(async () => {
      try {
        const result = await createAgreedTeamAction(parsed.data);
        if (!result.success || !result.data) return setError(result.message);
        setFailed(result.data.failed);
      } catch {
        setError("No pudimos conectar. Revisa tu internet e inténtalo de nuevo.");
      }
    });
  }

  if (failed) {
    return (
      <Message icon={CircleCheck} tone="success" title="Invitaciones enviadas">
        {failed.length
          ? `No pudimos escribir a ${failed.join(", ")}. Escríbenos para reenviar su invitación.`
          : "El equipo se forma cuando acepten. Te avisaremos por correo."}
      </Message>
    );
  }

  return (
    <>
      <p className="text-sm text-white/65">Hola {name},</p>
      <h1 className="mt-1 text-balance text-3xl font-bold leading-tight">Invita a tu equipo</h1>
      <form onSubmit={submit} noValidate className="mt-6 flex flex-col gap-5">
        <div>
          <label htmlFor="team-name" className="mb-1.5 block text-sm font-semibold">
            Nombre del equipo
          </label>
          <input
            id="team-name"
            autoComplete="off"
            maxLength={80}
            value={teamName}
            onChange={(event) => setTeamName(event.target.value)}
            className={`${FIELD} h-12`}
          />
        </div>

        <fieldset>
          <legend className="text-sm font-semibold">Correos de tus compañeros</legend>
          <p className="mb-2 mt-0.5 text-sm leading-6 text-white/55">
            Cada persona debe haberse inscrito por su cuenta.
          </p>
          <div className="flex flex-col gap-2">
            {emails.map((value, index) => (
              <div key={index} className="flex gap-2">
                <input
                  type="email"
                  inputMode="email"
                  autoComplete="off"
                  autoCapitalize="none"
                  aria-label={`Correo de la persona ${index + 1}`}
                  placeholder="correo@uni.pe"
                  value={value}
                  onChange={(event) => setEmail(index, event.target.value)}
                  className={`${FIELD} h-12`}
                />
                {emails.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setEmails((list) => list.filter((_, item) => item !== index))}
                    aria-label={`Quitar el correo ${index + 1}`}
                    className={`${BUTTON.ghost} min-h-12 px-3`}
                  >
                    <X aria-hidden="true" />
                  </button>
                )}
              </div>
            ))}
          </div>
          {emails.length < MAX_TEAM_SIZE - 1 && (
            <button type="button" onClick={() => setEmails((list) => [...list, ""])} className={`${BUTTON.ghost} mt-2 px-2`}>
              <Plus aria-hidden="true" />
              Agregar otra persona
            </button>
          )}
        </fieldset>

        {error && (
          <p role="alert" className="break-words text-sm leading-6 text-[#ff9aa0]">
            {error}
          </p>
        )}

        <button type="submit" disabled={pending} aria-busy={pending} className={`${BUTTON.primary} min-h-12 text-base`}>
          {pending ? "Enviando..." : "Enviar invitaciones"}
          {pending && <Loader2 aria-hidden="true" className="animate-spin motion-reduce:animate-none" />}
        </button>
      </form>
    </>
  );
}
