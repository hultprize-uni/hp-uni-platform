"use client";

import { useRef } from "react";
import { ArrowDown, ArrowUp, Pencil, Trash2 } from "lucide-react";
import { DecisionDialog } from "../decision-dialog";
import { ICON_BUTTON } from "../ui";

type Props = {
  name: string;
  first: boolean;
  last: boolean;
  disabled: boolean;
  onMove: (offset: -1 | 1) => void;
  /** Ausente si la edición se abre desde otro botón. */
  onEdit?: () => void;
  /** Ausente si la lista ya tiene la cantidad mínima. */
  onDelete?: () => void;
  /** Consecuencia de eliminar, para la confirmación. */
  deleteNote: string;
};

/** Acciones de una fila: ordenar, editar y eliminar con confirmación. */
export function RowActions({ name, first, last, disabled, onMove, onEdit, onDelete, deleteNote }: Props) {
  const confirm = useRef<HTMLDialogElement>(null);
  return (
    <div className="flex shrink-0">
      <button type="button" disabled={disabled || first} onClick={() => onMove(-1)} aria-label={`Subir ${name}`} title="Subir" className={ICON_BUTTON}>
        <ArrowUp aria-hidden="true" />
      </button>
      <button type="button" disabled={disabled || last} onClick={() => onMove(1)} aria-label={`Bajar ${name}`} title="Bajar" className={ICON_BUTTON}>
        <ArrowDown aria-hidden="true" />
      </button>
      {onEdit && (
        <button type="button" disabled={disabled} onClick={onEdit} aria-label={`Editar ${name}`} title="Editar" className={ICON_BUTTON}>
          <Pencil aria-hidden="true" />
        </button>
      )}
      {onDelete && (
        <button type="button" disabled={disabled} onClick={() => confirm.current?.showModal()} aria-label={`Eliminar ${name}`} title="Eliminar" className={ICON_BUTTON}>
          <Trash2 aria-hidden="true" />
        </button>
      )}
      <DecisionDialog
        dialogRef={confirm}
        title={`¿Eliminar «${name}»?`}
        confirmLabel="Eliminar"
        tone="danger"
        icon={Trash2}
        onClose={() => {}}
        onConfirm={() => {
          confirm.current?.close();
          onDelete?.();
        }}
      >
        <p>{deleteNote}</p>
      </DecisionDialog>
    </div>
  );
}
