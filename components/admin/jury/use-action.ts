"use client";

import { useState, useTransition } from "react";
import type { ActionResult } from "@/lib/actions/types";

/** Ejecuta una acción de servidor con su estado de espera y el mensaje de error que corresponda. */
export function useAction() {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run<T>(action: () => Promise<ActionResult<T>>, onSuccess: (result: ActionResult<T>) => void) {
    setError(null);
    startTransition(async () => {
      try {
        const result = await action();
        if (result.success) onSuccess(result);
        else setError(result.message);
      } catch {
        setError("No pudimos conectar con el servicio. Inténtalo de nuevo.");
      }
    });
  }
  return { error, pending, run };
}
