"use client";

import { createContext, useCallback, useContext, useEffect, useState, useTransition, type ReactNode } from "react";
import { unstable_rethrow } from "next/navigation";
import { Check, CircleAlert, X } from "lucide-react";
import type { ActionResult } from "@/lib/actions/types";
import { ICON_BUTTON } from "../ui";

type Notice = { id: number; success: boolean; message: string };

const ToastContext = createContext<(success: boolean, message: string) => void>(() => {});
const VISIBLE_MS = 5000;

/** Aviso del resultado de cada cambio. Vive en el marco del CMS para no perderse al cerrar un diálogo. */
export function CmsToastProvider({ children }: { children: ReactNode }) {
  const [notice, setNotice] = useState<Notice | null>(null);
  const show = useCallback((success: boolean, message: string) => setNotice({ id: Date.now(), success, message }), []);

  // Los errores permanecen hasta cerrarlos.
  useEffect(() => {
    if (!notice?.success) return;
    const timer = setTimeout(() => setNotice(null), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <div role="status" className="pointer-events-none fixed inset-x-4 bottom-4 z-40 flex justify-center sm:left-auto sm:right-6">
        {notice && (
          <div
            key={notice.id}
            className="pointer-events-auto flex max-w-md items-center gap-3 rounded-md border border-white/15 bg-(--hp-raised) py-1.5 pl-4 pr-1.5 text-sm text-white shadow-2xl"
          >
            {notice.success ? (
              <Check aria-hidden="true" className="size-4 shrink-0 text-(--hp-success)" />
            ) : (
              <CircleAlert aria-hidden="true" className="size-4 shrink-0 text-(--hp-danger)" />
            )}
            <p className="min-w-0">{notice.message}</p>
            <button type="button" onClick={() => setNotice(null)} aria-label="Cerrar aviso" className={ICON_BUTTON}>
              <X aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export const useCmsToast = () => useContext(ToastContext);

/** Ejecuta una acción del CMS y normaliza los fallos de conexión. */
export async function runCmsAction(action: () => Promise<ActionResult>): Promise<ActionResult> {
  try {
    return await action();
  } catch (error) {
    unstable_rethrow(error);
    return { success: false, message: "No pudimos confirmar el cambio. Recarga la página antes de volver a intentarlo." };
  }
}

/** Cambios de un solo toque, como ordenar o eliminar: ejecuta la acción y avisa del resultado. */
export function useCmsAction() {
  const toast = useCmsToast();
  const [pending, startTransition] = useTransition();
  const run = (action: () => Promise<ActionResult>) =>
    startTransition(async () => {
      const result = await runCmsAction(action);
      toast(result.success, result.message);
    });
  return { pending, run };
}
