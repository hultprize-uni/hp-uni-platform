"use client";

import { useEffect, useId, useState } from "react";
import Image from "next/image";
import { ImageUp } from "lucide-react";
import { publicImageSource } from "@/lib/cms/image-source";
import { cn } from "@/lib/utils";
import { MAX_LOGO_BYTES } from "@/lib/validations/cms-schema";
import { BUTTON } from "../ui";
import { useFieldError } from "./form";
import { getImageFrame, visibleArea, type ImageFrameName } from "./image-frames";

type Spec = readonly [term: string, value: string];

type Props = {
  name: string;
  label: string;
  current?: string | null;
  required?: boolean;
  /** Lugar de la web donde se muestra: define la medida recomendada y la zona visible. Sin él, se trata como un logo. */
  frame?: ImageFrameName;
  hint?: string;
};

const FORMAT: Spec = ["Formato", "PNG, JPG o WebP, hasta 2 MB"];
const LOGO_SPECS: Spec[] = [["Medida ideal", "Horizontal, 600 px de ancho o más"], ["Versión", "Para fondo claro"], FORMAT];

/** Selector de imagen. La vista previa muestra la foto completa y oscurece lo que el recorte de la web deja fuera. */
export function CmsImageField({ name, label, current, required = false, frame, hint }: Props) {
  const id = useId();
  const error = useFieldError(name);
  const [file, setFile] = useState<{ name: string; url: string } | null>(null);
  useEffect(() => () => { if (file) URL.revokeObjectURL(file.url); }, [file]);
  const source = file?.url ?? publicImageSource(current);
  const [size, setSize] = useState<{ source: string; width: number; height: number } | null>(null);
  const shape = frame && getImageFrame(frame);
  const measured = size?.source === source ? size : null;
  const area = shape && !shape.variable && measured ? visibleArea(measured, shape) : null;
  const cropped = area !== null && (shape?.round || Math.min(area.width, area.height) < 98);
  const small = shape && measured && (measured.width < shape.width * 0.75 || measured.height < shape.height * 0.75);
  const specs: Spec[] = shape ? [["Medida ideal", `${shape.width} × ${shape.height} px`], FORMAT] : LOGO_SPECS;
  const note = [shape?.note, hint].filter(Boolean).join(" ");

  return (
    <div className="grid gap-1.5 sm:col-span-2">
      <span className="text-sm font-medium text-white/85">{label}</span>
      <div className="flex flex-wrap items-start gap-x-5 gap-y-4">
        {source ? (
          <figure className="shrink-0">
            <div className={cn("relative w-fit overflow-hidden rounded border border-white/15", frame ? "bg-black/25" : "bg-white p-2")}>
              <Image
                src={source}
                alt={file ? "Vista previa del archivo elegido" : "Imagen actual"}
                width={416}
                height={416}
                unoptimized
                onLoad={({ currentTarget: { naturalWidth: width, naturalHeight: height } }) => setSize({ source, width, height })}
                className="block h-auto max-h-52 w-auto max-w-52"
              />
              {area && cropped && (
                <div
                  aria-hidden="true"
                  className={cn("absolute shadow-[0_0_0_999px_rgb(0_0_0/0.65)] outline-1 -outline-offset-1 outline-white/70", shape?.round && "rounded-full")}
                  style={{ left: `${area.left}%`, top: `${area.top}%`, width: `${area.width}%`, height: `${area.height}%` }}
                />
              )}
            </div>
            {cropped && <figcaption className="mt-1.5 text-xs text-white/60">Lo oscurecido no se ve en la web</figcaption>}
          </figure>
        ) : (
          <div
            className="grid w-44 shrink-0 place-items-center rounded border border-dashed border-white/25 bg-black/25 text-xs text-white/55"
            style={{ aspectRatio: shape ? `${shape.width} / ${shape.height}` : "16 / 10" }}
          >
            Sin imagen
          </div>
        )}
        <div className="min-w-0 flex-1 basis-48">
          <input
            id={id}
            name={name}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            required={required}
            aria-invalid={error ? true : undefined}
            aria-describedby={`${id}-hint`}
            className="peer sr-only"
            onChange={(event) => {
              const input = event.currentTarget;
              const selected = input.files?.[0];
              input.setCustomValidity(selected && selected.size > MAX_LOGO_BYTES ? "La imagen supera los 2 MB. Elige una más liviana." : "");
              input.reportValidity();
              setFile(selected ? { name: selected.name, url: URL.createObjectURL(selected) } : null);
            }}
          />
          <label
            htmlFor={id}
            className={cn(BUTTON.secondary, "cursor-pointer peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-pink")}
          >
            <ImageUp aria-hidden="true" />
            {current ? "Reemplazar" : "Elegir imagen"}
          </label>
          <div id={`${id}-hint`} className="mt-3 text-xs leading-5">
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
              {specs.map(([term, value]) => (
                <div key={term} className="col-span-2 grid grid-cols-subgrid">
                  <dt className="text-white/55">{term}</dt>
                  <dd className="min-w-0 font-medium text-white/85">{value}</dd>
                </div>
              ))}
              {measured && (
                <div className="col-span-2 grid grid-cols-subgrid">
                  <dt className="text-white/55">{file ? "Elegida" : "Actual"}</dt>
                  <dd className={cn("min-w-0 font-medium", small ? "text-brand-yellow" : "text-white/85")}>
                    {measured.width} × {measured.height} px{small && " (puede verse borrosa)"}
                  </dd>
                </div>
              )}
            </dl>
            {note && <p className="mt-2.5 border-l-2 border-(--hp-bar) pl-2.5 text-white/65">{note}</p>}
          </div>
          {error && <p className="mt-1 text-xs leading-5 text-[#ff9aa0]">{error}</p>}
        </div>
      </div>
    </div>
  );
}
