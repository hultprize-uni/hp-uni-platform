"use client";

import { useId, type ReactNode, type RefObject } from "react";
import { Button } from "@/components/ui/button";
import { acceptClass, secondaryClass } from "./review-styles";

type Props = {
  dialogRef: RefObject<HTMLDialogElement | null>;
  title: string;
  confirmLabel: string;
  tone?: "primary" | "danger";
  onConfirm: () => void;
  onClose: () => void;
  children: ReactNode;
};

/**
 * Confirmación previa a una decisión con efectos que conviene meditar: rechazar (NEC-07) o enviar correos que no
 * se pueden retirar. El foco inicial cae en Cancelar y un clic en el fondo cierra el diálogo.
 */
export function DecisionDialog({ dialogRef, title, confirmLabel, tone = "primary", onConfirm, onClose, children }: Props) {
  const titleId = useId();
  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialogRef.current?.close();
      }}
      className="m-auto w-[calc(100%-2.5rem)] max-w-md border border-white/20 bg-[#201d2e] p-0 text-white backdrop:bg-black/70"
    >
      <div className="p-6 sm:p-7">
        <h2 id={titleId} className="text-balance text-xl font-semibold">
          {title}
        </h2>
        <div className="mt-3 space-y-3 text-sm leading-relaxed text-white/70">{children}</div>
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" autoFocus onClick={() => dialogRef.current?.close()} className={secondaryClass()}>
            Cancelar
          </Button>
          <Button
            type="button"
            variant={tone === "danger" ? "destructive" : "default"}
            onClick={onConfirm}
            className={tone === "danger" ? "min-h-10 rounded-none px-4 text-sm font-semibold" : acceptClass()}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
