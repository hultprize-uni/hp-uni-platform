"use client";

import { createContext, useContext, useEffect, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { Loader2 } from "lucide-react";
import type { ActionResult } from "@/lib/actions/types";
import { cn } from "@/lib/utils";
import { BUTTON } from "../ui";
import { runCmsAction, useCmsToast } from "./toast";

const ErrorsContext = createContext<Record<string, string[]>>({});

export const useFieldError = (name: string): string | undefined => useContext(ErrorsContext)[name]?.[0];

type Props = {
  action: (data: FormData) => Promise<ActionResult>;
  children: ReactNode;
  submitLabel?: string;
  onSaved?: () => void;
  /** Presente en los diálogos: muestra Cancelar. */
  onCancel?: () => void;
  onDirty?: () => void;
  className?: string;
};

/** Formulario del CMS: habilita Guardar al haber cambios y muestra los errores junto a cada campo. */
export function CmsForm({ action, children, submitLabel = "Guardar cambios", onSaved, onCancel, onDirty, className }: Props) {
  const toast = useCmsToast();
  const [result, setResult] = useState<ActionResult>();
  const [dirty, setDirty] = useState(false);
  const [pending, startTransition] = useTransition();
  const inDialog = Boolean(onCancel);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(async () => {
      const next = await runCmsAction(() => action(data));
      setResult(next);
      if (!next.success) return;
      setDirty(false);
      toast(true, next.message);
      onSaved?.();
    });
  }

  function markDirty() {
    setDirty(true);
    onDirty?.();
  }

  return (
    <form onSubmit={submit} onInput={markDirty}>
      <ErrorsContext.Provider value={result?.errors ?? {}}>
        <fieldset disabled={pending} className={cn("grid min-w-0 gap-4 sm:grid-cols-2", className)}>
          {children}
        </fieldset>
      </ErrorsContext.Provider>
      <div className="mt-5 flex flex-wrap items-center justify-end gap-x-3 gap-y-2">
        <p role="alert" className="mr-auto min-w-0 text-sm text-[#ff9aa0]">
          {result && !result.success && result.message}
        </p>
        {!inDialog && dirty && !pending && <p className="text-sm text-white/60">Cambios sin guardar</p>}
        {onCancel && (
          <button type="button" onClick={onCancel} disabled={pending} className={BUTTON.ghost}>
            Cancelar
          </button>
        )}
        <button type="submit" disabled={pending || !dirty} className={inDialog || dirty ? BUTTON.primary : BUTTON.secondary}>
          {pending && <Loader2 aria-hidden="true" className="animate-spin motion-reduce:animate-none" />}
          {pending ? "Guardando…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
