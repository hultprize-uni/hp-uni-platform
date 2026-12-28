"use client";

import { useState, type ReactNode } from "react";
import { Plus } from "lucide-react";
import type { ActionResult } from "@/lib/actions/types";
import type { ArrangeChange } from "@/lib/cms/arrange";
import { BUTTON } from "../ui";
import { EditorDialog } from "./editor-dialog";
import { RowActions } from "./row-actions";
import { useCmsAction } from "./toast";

/** Botones para ordenar y eliminar una pieza de una lista guardada como un solo bloque de contenido. */
export function ArrangeActions({ name, index, count, min, action, deleteNote }: {
  name: string;
  index: number;
  count: number;
  min: number;
  action: (change: ArrangeChange) => Promise<ActionResult>;
  deleteNote: string;
}) {
  const { pending, run } = useCmsAction();
  return (
    <RowActions
      name={name}
      first={index === 0}
      last={index === count - 1}
      disabled={pending}
      onMove={(offset) => run(() => action({ type: "move", index, offset }))}
      onDelete={count > min ? () => run(() => action({ type: "delete", index })) : undefined}
      deleteNote={deleteNote}
    />
  );
}

/** Botón que abre el formulario de una pieza nueva. */
export function AddPiece({ label, title, action, children }: {
  label: string;
  title: string;
  action: (data: FormData) => Promise<ActionResult>;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={BUTTON.secondary}>
        <Plus aria-hidden="true" />
        {label}
      </button>
      {open && (
        <EditorDialog title={title} submitLabel="Agregar" action={action} onClose={() => setOpen(false)}>
          {children}
        </EditorDialog>
      )}
    </>
  );
}
