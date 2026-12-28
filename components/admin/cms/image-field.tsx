"use client";

import { useEffect, useId, useState } from "react";
import Image from "next/image";
import { ImageUp } from "lucide-react";
import { publicImageSource } from "@/lib/cms/image-source";
import { cn } from "@/lib/utils";
import { MAX_LOGO_BYTES } from "@/lib/validations/cms-schema";
import { BUTTON } from "../ui";
import { useFieldError } from "./form";

type Props = {
  name: string;
  label: string;
  current?: string | null;
  required?: boolean;
  /** Muestra la imagen completa sobre fondo blanco, como se publica un logo. */
  logo?: boolean;
  hint?: string;
};

/** Selector de imagen con vista previa del archivo actual o del elegido. */
export function CmsImageField({ name, label, current, required = false, logo = false, hint }: Props) {
  const id = useId();
  const error = useFieldError(name);
  const [file, setFile] = useState<{ name: string; url: string } | null>(null);
  useEffect(() => () => { if (file) URL.revokeObjectURL(file.url); }, [file]);
  const source = file?.url ?? publicImageSource(current);

  return (
    <div className="grid gap-1.5 sm:col-span-2">
      <span className="text-sm font-medium text-white/85">{label}</span>
      <div className="flex flex-wrap items-center gap-4">
        <div className={cn("grid h-28 w-44 shrink-0 place-items-center overflow-hidden rounded border border-white/15", logo && source ? "bg-white" : "bg-black/25")}>
          {source ? (
            <Image
              src={source}
              alt={file ? "Vista previa del archivo elegido" : "Imagen actual"}
              width={352}
              height={224}
              unoptimized
              className={cn("size-full", logo ? "object-contain p-2" : "object-cover")}
            />
          ) : (
            <span className="text-xs text-white/55">Sin imagen</span>
          )}
        </div>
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
          <p id={`${id}-hint`} className="mt-2 text-xs leading-5 text-white/55 [overflow-wrap:anywhere]">
            {file ? file.name : <>PNG, JPG o WebP, hasta 2 MB. {hint}</>}
          </p>
          {error && <p className="mt-1 text-xs leading-5 text-[#ff9aa0]">{error}</p>}
        </div>
      </div>
    </div>
  );
}
