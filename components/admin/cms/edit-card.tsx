"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import { Pencil } from "lucide-react";
import type { ActionResult } from "@/lib/actions/types";
import { publicImageSource } from "@/lib/cms/image-source";
import { BUTTON, ICON_BUTTON } from "../ui";
import { EditorDialog } from "./editor-dialog";
import { getImageFrame, type ImageFrameName } from "./image-frames";

type Props = {
  action: (data: FormData) => Promise<ActionResult>;
  title: string;
  detail?: string;
  /** Posición o rótulo breve sobre el título. */
  eyebrow?: string;
  /** Presente en las piezas con foto, aunque todavía no tengan una. */
  image?: string | null;
  /** Lugar de la web donde se muestra la foto; la miniatura toma su proporción, sin recortar la imagen. */
  frame?: ImageFrameName;
  dialogTitle: string;
  /** Botones adicionales, como ordenar y eliminar. */
  actions?: ReactNode;
  /** Campos del formulario; se montan al abrir el diálogo. */
  children: ReactNode;
};

/** Pieza editable de la landing: tarjeta si lleva foto, fila si es solo texto. Va dentro de una lista. */
export function EditCard({ action, title, detail, eyebrow, image, frame = "carousel", dialogTitle, actions, children }: Props) {
  const [open, setOpen] = useState(false);
  const source = publicImageSource(image);
  const dialog = open && (
    <EditorDialog title={dialogTitle} action={action} onClose={() => setOpen(false)}>
      {children}
    </EditorDialog>
  );
  const text = (
    <div className="min-w-0 flex-1">
      {eyebrow && <p className="text-xs font-medium text-brand-pink-3">{eyebrow}</p>}
      <h3 className="text-sm font-semibold leading-snug [overflow-wrap:anywhere]">{title}</h3>
      {detail && <p className="mt-1 line-clamp-2 text-sm leading-5 text-white/60">{detail}</p>}
    </div>
  );

  if (image === undefined) {
    return (
      <li className="flex flex-wrap items-center justify-end gap-x-3 py-3 first:pt-0 last:pb-0 sm:flex-nowrap">
        <div className="min-w-0 flex-1 basis-full sm:basis-auto">{text}</div>
        <div className="flex shrink-0">
        <button type="button" onClick={() => setOpen(true)} aria-label={`Editar ${title}`} className={ICON_BUTTON}>
          <Pencil aria-hidden="true" />
        </button>
        {actions}
        </div>
        {dialog}
      </li>
    );
  }

  const { width, height } = getImageFrame(frame);
  return (
    <li className="flex flex-col overflow-hidden rounded border border-white/10 bg-(--hp-panel-head)">
      <div className="relative grid place-items-center bg-white/5" style={{ aspectRatio: `${width} / ${height}` }}>
        {source ? (
          <Image src={source} alt="" fill sizes="(min-width: 1024px) 20rem, 50vw" className="object-contain" unoptimized={!source.startsWith("/")} />
        ) : (
          <span className="text-xs text-white/55">Falta la foto</span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-3">
        {text}
        <button type="button" onClick={() => setOpen(true)} aria-label={`Editar ${title}`} className={BUTTON.secondary}>
          <Pencil aria-hidden="true" />
          Editar
        </button>
        {actions && <div className="-my-1 flex justify-center">{actions}</div>}
      </div>
      {dialog}
    </li>
  );
}
