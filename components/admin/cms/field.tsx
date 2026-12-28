"use client";

import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { FIELD } from "../ui";
import { useFieldError } from "./form";

type Props = {
  name: string;
  label: string;
  defaultValue?: string | null;
  max?: number;
  type?: "text" | "url" | "email" | "number" | "date" | "time" | "datetime-local";
  optional?: boolean;
  /** Cantidad de líneas; con más de una se usa un área de texto. */
  rows?: number;
  /** Ocupa las dos columnas del formulario. */
  wide?: boolean;
  placeholder?: string;
  hint?: ReactNode;
  list?: string;
  options?: readonly { value: string; label: string }[];
};

/** Campo del CMS con su etiqueta, ayuda y error. */
export function CmsField({ name, label, defaultValue, max, type = "text", optional, rows = 1, wide = rows > 1, placeholder, hint, list, options }: Props) {
  const id = useId();
  const error = useFieldError(name);
  const shared = {
    id,
    name,
    required: !optional,
    defaultValue: defaultValue ?? "",
    "aria-invalid": error ? true : undefined,
    "aria-describedby": cn(hint && `${id}-hint`, error && `${id}-error`) || undefined,
  };

  return (
    <div className={cn("grid min-w-0 content-start gap-1.5", wide && "sm:col-span-2")}>
      <label htmlFor={id} className="text-sm font-medium text-white/85">
        {label}
        {optional && <span className="font-normal text-white/55"> (opcional)</span>}
      </label>
      {options ? (
        <select {...shared} className={FIELD}>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : rows > 1 ? (
        <textarea {...shared} rows={rows} maxLength={max} placeholder={placeholder} className={cn(FIELD, "h-auto py-2.5 leading-6")} />
      ) : (
        <input {...shared} type={type} maxLength={max} placeholder={placeholder} list={list} className={FIELD} />
      )}
      {hint && (
        <p id={`${id}-hint`} className="text-xs leading-5 text-white/55">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-xs leading-5 text-[#ff9aa0]">
          {error}
        </p>
      )}
    </div>
  );
}

/** Interruptor de sí o no. El campo oculto permite distinguir "desactivado" de "no enviado". */
export function CmsSwitch({ name, label, hint, defaultChecked }: { name: string; label: string; hint?: string; defaultChecked?: boolean }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 sm:col-span-2">
      <input type="hidden" name={name} value="off" />
      <input
        type="checkbox"
        role="switch"
        name={name}
        value="on"
        defaultChecked={defaultChecked}
        className="relative h-6 w-11 shrink-0 cursor-pointer appearance-none rounded-full bg-white/20 transition-colors before:absolute before:left-0.5 before:top-0.5 before:size-5 before:rounded-full before:bg-white before:transition-transform checked:bg-brand-pink checked:before:translate-x-5"
      />
      <span className="min-w-0 text-sm">
        <span className="block font-medium text-white">{label}</span>
        {hint && <span className="block leading-5 text-white/60">{hint}</span>}
      </span>
    </label>
  );
}
