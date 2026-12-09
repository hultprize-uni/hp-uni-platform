"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { signOut } from "@/app/logout/actions";
import { SessionOverlay } from "./session-overlay";

type Props = {
  variant?: "default" | "outline" | "ghost";
  className?: string;
  /** Muestra solo el ícono; el nombre accesible sigue siendo "Cerrar sesión". */
  iconOnly?: boolean;
};

export function LogoutButton({ variant = "default", className, iconOnly = false }: Props = {}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  return (
    <form action={async () => {
      if (pending) return;
      setPending(true);
      setError("");
      try {
        // Al cerrar bien, la acción redirige a la pantalla de acceso y la pantalla de transición se desmonta con la página.
        const result = await signOut();
        if (result?.error) {
          setError(result.error);
          setPending(false);
        }
        router.refresh();
      } catch {
        setError("No pudimos cerrar la sesión. Inténtalo de nuevo.");
        setPending(false);
      }
    }} className={iconOnly ? "relative" : "space-y-2"}>
      {iconOnly ? (
        <button
          type="submit"
          disabled={pending}
          aria-label="Cerrar sesión"
          title="Cerrar sesión"
          className="flex size-10 items-center justify-center rounded text-white/65 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-50"
        >
          <LogOut aria-hidden="true" className="size-[1.15rem]" />
        </button>
      ) : (
        <Button type="submit" variant={variant} className={className} disabled={pending}>{pending ? "Cerrando sesión..." : "Cerrar sesión"}</Button>
      )}
      <p aria-live="polite" className={iconOnly ? `absolute bottom-full right-0 w-56 rounded bg-brand-ink text-xs text-red-300 ${error ? "mb-2 border border-destructive/40 p-2" : "sr-only"}` : "text-sm text-destructive"}>{error}</p>
      {pending && <SessionOverlay message="Cerrando sesión..." />}
    </form>
  );
}
