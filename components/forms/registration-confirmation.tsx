"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { ArrowUpRight, CircleCheck } from "lucide-react";

import { canSelfFormTeam, SELF_TEAM_DEADLINE } from "@/lib/matchmaking/proposal";
import { WHATSAPP_GROUP_URL } from "@/lib/public-content";
import { CONTACT_CHANNELS } from "@/lib/site-config";

const secondaryAction =
  "inline-flex min-h-12 items-center justify-center rounded-md border border-white/25 px-5 text-sm font-semibold text-white transition-colors hover:bg-white/5";

/**
 * Reemplaza el formulario tras una inscripción correcta. El registro envía a cada integrante un
 * correo con la comunidad de WhatsApp (lib/registration/notify.ts); las credenciales se envían a quien lidera cuando la
 * organización admite la postulación (lib/admin/credentials-delivery.ts).
 */
export function RegistrationConfirmation({
  message,
  emails,
  leaderEmail,
  onRestart,
}: {
  message: string;
  emails: string[];
  /** `null` en una inscripción individual: el liderazgo se define al formar el equipo. */
  leaderEmail: string | null;
  onRestart: () => void;
}) {
  const title = useRef<HTMLHeadingElement>(null);
  const contactEmail = CONTACT_CHANNELS.email;

  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, []);

  return (
    <section
      aria-labelledby="confirmation-title"
      className="rounded-lg border border-brand-pink/40 bg-card p-6 sm:p-8"
    >
      <CircleCheck className="size-10 text-brand-pink" aria-hidden="true" />
      <h2
        id="confirmation-title"
        ref={title}
        tabIndex={-1}
        className="mt-4 text-2xl font-semibold tracking-tight text-white outline-none"
      >
        Inscripción enviada
      </h2>
      <p className="mt-2 text-pretty text-white/80">{message}</p>

      <h3 className="mt-8 text-lg font-semibold text-white">Qué sigue</h3>
      <ol className="mt-3 list-decimal space-y-3 pl-5 leading-relaxed text-muted-foreground marker:text-brand-pink-3">
        <li>
          Enviaremos un correo con el enlace a la comunidad de WhatsApp a{" "}
          <span className="break-words font-medium text-white">{emails.join(", ")}</span>. Revisa también la
          carpeta de spam.
        </li>
        {leaderEmail ? (
          <>
            <li>La organización revisa la postulación y avisa a todo el equipo si es admitida.</li>
            <li>
              El usuario y la contraseña del portal, donde se suben los entregables, llegarán a quien lidera:{" "}
              <span className="break-words font-medium text-white">{leaderEmail}</span>.
            </li>
          </>
        ) : (
          <>
            <li>
              {canSelfFormTeam() ? (
                <>
                  Tienes hasta el {SELF_TEAM_DEADLINE.label} para{" "}
                  <Link href="/formar-equipo" className="text-brand-pink-3 underline underline-offset-4">
                    armar tu propio equipo
                  </Link>
                  . Pasado ese plazo, la organización formará los equipos.
                </>
              ) : (
                "La organización formará tu equipo."
              )}
            </li>
            <li>Te avisaremos por correo cuando tu equipo quede admitido.</li>
          </>
        )}
      </ol>

      {contactEmail && (
        <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
          ¿Escribiste mal algún dato? Avísanos a{" "}
          <a className="break-words text-brand-pink-3 underline underline-offset-4" href={`mailto:${contactEmail}`}>
            {contactEmail}
          </a>
          .
        </p>
      )}

      <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        {WHATSAPP_GROUP_URL && (
          <a
            href={WHATSAPP_GROUP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-brand-pink px-5 text-sm font-semibold text-brand-ink hover:bg-brand-pink-2"
          >
            Unirme a la comunidad de WhatsApp
            <ArrowUpRight className="size-4" aria-hidden="true" />
            <span className="sr-only"> (abre en una pestaña nueva)</span>
          </a>
        )}
        <Link href="/#inicio" className={secondaryAction}>
          Volver al inicio
        </Link>
        <button type="button" onClick={onRestart} className={secondaryAction}>
          Hacer otra inscripción
        </button>
      </div>
    </section>
  );
}
