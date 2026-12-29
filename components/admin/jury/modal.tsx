"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { ICON_BUTTON } from "../ui";

type Props = { title: string; description?: ReactNode; busy?: boolean; wide?: boolean; onClose: () => void; children: ReactNode };

/** Ventana modal que se abre al montarse. Mientras `busy`, no se puede cerrar. */
export function Modal({ title, description, busy = false, wide = false, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(event) => busy && event.preventDefault()}
      className={cn(
        "m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-y-auto overscroll-contain rounded-md border border-white/15 bg-(--hp-panel) p-5 text-left text-white shadow-2xl backdrop:bg-black/70 sm:p-6",
        wide ? "max-w-3xl" : "max-w-md",
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <h2 id={titleId} className="text-balance text-xl font-semibold leading-snug">
          {title}
        </h2>
        <button type="button" aria-label="Cerrar" disabled={busy} onClick={() => ref.current?.close()} className={`${ICON_BUTTON} -mr-2 -mt-2`}>
          <X aria-hidden="true" />
        </button>
      </div>
      {description && <div className="mt-1 text-sm leading-6 text-white/65">{description}</div>}
      <div className="mt-5">{children}</div>
    </dialog>
  );
}
