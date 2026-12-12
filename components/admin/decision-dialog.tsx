"use client";

import { useId, type ReactNode, type RefObject } from "react";
import { CircleAlert, Mail, X, type LucideIcon } from "lucide-react";
import { BUTTON } from "./ui";

type Props = {
  dialogRef: RefObject<HTMLDialogElement | null>;
  title: string;
  confirmLabel: string;
  tone?: "primary" | "danger";
  /** Ícono de la cabecera; por omisión un sobre, o una alerta si el tono es de peligro. */
  icon?: LucideIcon;
  onConfirm: () => void;
  onClose: () => void;
  children: ReactNode;
};

/**
 * Confirmación previa a una decisión con efectos que conviene meditar: rechazar (NEC-07) o enviar correos que no
 * se pueden retirar. El foco inicial cae en Cancelar y un clic en el fondo cierra el diálogo.
 */
export function DecisionDialog({ dialogRef, title, confirmLabel, tone = "primary", icon, onConfirm, onClose, children }: Props) {
  const titleId = useId();
  const danger = tone === "danger";
  const Icon = icon ?? (danger ? CircleAlert : Mail);
  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialogRef.current?.close();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md overscroll-contain rounded-md border border-white/15 bg-(--hp-panel) p-0 text-left text-white shadow-2xl backdrop:bg-black/70"
    >
      <div className="p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <span
            aria-hidden="true"
            className={`flex size-10 shrink-0 items-center justify-center rounded-full ${danger ? "bg-(--hp-danger)/15 text-(--hp-danger)" : "bg-brand-pink/15 text-brand-pink-3"}`}
          >
            <Icon className="size-5" />
          </span>
          <div className="min-w-0">
            <h2 id={titleId} className="text-balance text-xl font-semibold leading-snug">
              {title}
            </h2>
            <div className="mt-2 space-y-3 text-sm leading-relaxed text-white/70">{children}</div>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button type="button" autoFocus onClick={() => dialogRef.current?.close()} className={BUTTON.ghost}>
            Cancelar
          </button>
          <button type="button" onClick={onConfirm} className={danger ? BUTTON.danger : BUTTON.primary}>
            {confirmLabel}
            {danger && <X aria-hidden="true" />}
          </button>
        </div>
      </div>
    </dialog>
  );
}
