"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import type { ActionResult } from "@/lib/actions/types";
import { ICON_BUTTON } from "../ui";
import { CmsForm } from "./form";

type Props = {
  title: string;
  action: (data: FormData) => Promise<ActionResult>;
  onClose: () => void;
  children: ReactNode;
  submitLabel?: string;
};

/** Diálogo de edición. Se monta abierto; un clic en el fondo no lo cierra, para no perder lo escrito. */
export function EditorDialog({ title, action, onClose, children, submitLabel }: Props) {
  const titleId = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const dirty = useRef(false);

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  function dismiss() {
    if (dirty.current && !window.confirm("Hay cambios sin guardar. ¿Descartarlos?")) return;
    dialog.current?.close();
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onClose={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onCancel={(event) => {
        // El selector de archivos también emite "cancel" y burbujea hasta aquí.
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        dismiss();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-2xl overscroll-contain rounded-md border border-white/15 bg-(--hp-panel) p-0 text-left text-white shadow-2xl backdrop:bg-black/70"
    >
      <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-(--hp-panel-head) py-2 pl-5 pr-2 sm:pl-6">
        <h2 id={titleId} className="min-w-0 text-lg font-semibold leading-snug [overflow-wrap:anywhere]">
          {title}
        </h2>
        <button type="button" onClick={dismiss} aria-label="Cerrar" className={ICON_BUTTON}>
          <X aria-hidden="true" />
        </button>
      </div>
      <div className="p-5 sm:p-6">
        <CmsForm
          action={action}
          submitLabel={submitLabel}
          onSaved={() => dialog.current?.close()}
          onCancel={dismiss}
          onDirty={() => { dirty.current = true; }}
        >
          {children}
        </CmsForm>
      </div>
    </dialog>
  );
}
