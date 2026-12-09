"use client";

import { useId, type RefObject } from "react";
import { Button } from "@/components/ui/button";
import { ACCEPT_CLASS, SECONDARY_CLASS } from "./review-styles";

type Props = {
  dialogRef: RefObject<HTMLDialogElement | null>;
  teamName: string;
  onConfirm: () => void;
};

/** Advertencia previa al rechazo (NEC-07). El rechazo es reversible, y el texto lo indica. */
export function RejectDialog({ dialogRef, teamName, onConfirm }: Props) {
  const titleId = useId();
  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="m-auto w-[calc(100%-2.5rem)] max-w-md rounded-lg border border-white/20 bg-[#201d2e] p-7 text-white backdrop:bg-black/70"
    >
      <h2 id={titleId} className="text-xl font-semibold">
        ¿Estás seguro de rechazar a {teamName}?
      </h2>
      <p className="mt-3 text-sm leading-relaxed text-white/70">
        La postulación pasará a estado rechazado. No se pierde ningún dato y se puede volver a aceptar cuando se
        desee.
      </p>
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => dialogRef.current?.close()} className={SECONDARY_CLASS}>
          Cancelar
        </Button>
        <Button type="button" onClick={onConfirm} className={ACCEPT_CLASS}>
          Sí, rechazar
        </Button>
      </div>
    </dialog>
  );
}
