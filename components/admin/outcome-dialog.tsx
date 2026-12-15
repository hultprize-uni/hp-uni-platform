"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Ban, Check, CircleAlert, Eye, Mail, RotateCcw } from "lucide-react";
import { BUTTON } from "./ui";
import styles from "./outcome-dialog.module.css";

export type Outcome = {
  intent: "accept" | "reject" | "resend" | "restore";
  state: "sending" | "success" | "error";
  teamName: string;
  recipients: string[];
  /** Mensaje devuelto por la acción; solo se muestra cuando falla. */
  message?: string;
  onRetry?: () => void;
  /** Enlace al detalle del equipo, para ofrecerlo cuando la decisión se toma desde la lista. */
  detailHref?: string;
};

const OutcomeContext = createContext<(outcome: Outcome) => void>(() => {});

export const useShowOutcome = () => useContext(OutcomeContext);

/**
 * Aviso del resultado de una decisión sobre una postulación. Vive en el marco del panel y no en la fila, porque la
 * fila puede desaparecer de la lista al cambiar de estado y el aviso debe permanecer.
 */
export function OutcomeProvider({ children }: { children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  useEffect(() => {
    if (outcome && !dialog.current?.open) dialog.current?.showModal();
  }, [outcome]);

  return (
    <OutcomeContext.Provider value={setOutcome}>
      {children}
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        onClose={() => setOutcome(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget && outcome?.state !== "sending") dialog.current?.close();
        }}
        className={`${styles.dialog} m-auto w-[calc(100%-2rem)] max-w-md overflow-y-auto overscroll-contain rounded-md border border-white/15 bg-(--hp-panel) p-0 text-white shadow-2xl backdrop:bg-black/75`}
      >
        {outcome && <OutcomeContent outcome={outcome} titleId={titleId} onDismiss={() => dialog.current?.close()} />}
      </dialog>
    </OutcomeContext.Provider>
  );
}

function copyFor({ intent, state, teamName, message }: Outcome): { title: string; body: string } {
  if (state === "error") return { title: "No se pudo completar", body: message ?? "Inténtalo de nuevo." };
  if (intent === "reject") {
    return state === "sending"
      ? { title: "Rechazando la postulación…", body: "Tarda solo un momento." }
      : { title: "Postulación rechazada", body: `${teamName} no participará. Puedes volver a admitirlo desde el filtro Rechazados.` };
  }
  if (intent === "restore") {
    return state === "sending"
      ? { title: "Devolviendo a pendientes…", body: "Tarda solo un momento." }
      : { title: "Devuelta a pendientes", body: `${teamName} volvió a la lista. Ya puede formar equipo desde Formar equipos.` };
  }
  if (state === "sending")
    return { title: "Enviando credenciales…", body: "Estamos creando las contraseñas y enviando los correos. No cierres esta pestaña." };
  return intent === "resend"
    ? { title: "Credenciales reenviadas", body: "Cada integrante tiene en su correo una contraseña temporal nueva." }
    : { title: `¡${teamName} ya está dentro!`, body: "Cada integrante recibió su usuario, una contraseña temporal y el enlace del portal." };
}

function OutcomeContent({ outcome, titleId, onDismiss }: { outcome: Outcome; titleId: string; onDismiss: () => void }) {
  const { intent, state, recipients, onRetry, detailHref } = outcome;
  const { title, body } = copyFor(outcome);
  const sent = state === "success";
  const mail = intent === "accept" || intent === "resend";
  const band = state === "error" ? styles.bandError : mail ? styles.bandBrand : styles.bandNeutral;

  return (
    <>
      <div aria-hidden="true" className={`${styles.band} ${band}`}>
        {sent && mail && (
          <span className={styles.squares}>
            <i /><i /><i /><i /><i /><i />
          </span>
        )}
        <span key={state} className={styles.badge}>
          {state === "error" ? (
            <CircleAlert className="size-8 text-(--hp-danger)" />
          ) : !mail ? (
            intent === "restore" ? <RotateCcw className="size-8 text-white/80" /> : <Ban className="size-8 text-white/80" />
          ) : sent ? (
            <svg viewBox="0 0 32 32" className="size-9 text-(--hp-success)" fill="none">
              <path className={styles.check} d="M7 17l6 6 12-13" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" pathLength="1" />
            </svg>
          ) : (
            <Mail className={`size-8 text-brand-pink-3 ${styles.flying}`} />
          )}
        </span>
        {state === "sending" && <span className={styles.progress} />}
      </div>

      <div className="px-5 pb-5 pt-5 text-center sm:px-6 sm:pb-6">
        <div role="status">
          <h2 id={titleId} className="text-balance break-words text-2xl font-bold leading-tight tracking-tight">
            {title}
          </h2>
          <p className="mx-auto mt-2 max-w-sm text-pretty text-sm leading-relaxed text-white/70">{body}</p>
        </div>

        {mail && state !== "error" && recipients.length > 0 && (
          <ul className="mt-5 divide-y divide-white/10 rounded border border-white/10 bg-black/20 text-left text-sm">
            {recipients.map((email, index) => (
              <li key={email} style={{ "--i": index } as CSSProperties} className={`flex items-center gap-3 px-3 py-2.5 ${sent ? styles.recipient : ""}`}>
                {sent ? (
                  <Check aria-hidden="true" className="size-4 shrink-0 text-(--hp-success)" />
                ) : (
                  <Mail aria-hidden="true" className="size-4 shrink-0 text-white/45" />
                )}
                <span className={`min-w-0 break-all ${sent ? "text-white/90" : "text-white/60"}`}>{email}</span>
              </li>
            ))}
          </ul>
        )}

        {state !== "sending" && (
          <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-center [&>*]:sm:min-w-36">
            {state === "error" ? (
              <>
                <button type="button" onClick={onDismiss} className={BUTTON.ghost}>
                  Cerrar
                </button>
                {onRetry && (
                  <button type="button" autoFocus onClick={onRetry} className={BUTTON.primary}>
                    Reintentar
                    <RotateCcw aria-hidden="true" />
                  </button>
                )}
              </>
            ) : (
              <>
                {detailHref && (
                  <Link href={detailHref} onClick={onDismiss} className={BUTTON.secondary}>
                    Ver detalle
                    <Eye aria-hidden="true" />
                  </Link>
                )}
                <button type="button" autoFocus onClick={onDismiss} className={BUTTON.primary}>
                  {mail ? "Listo" : "Entendido"}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </>
  );
}
