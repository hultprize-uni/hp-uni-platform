"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { signOut } from "@/app/logout/actions";
import { SessionOverlay } from "./session-overlay";

type Props = { variant?: "default" | "outline" | "ghost"; className?: string };

export function LogoutButton({ variant = "default", className }: Props = {}) {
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
    }} className="space-y-2">
      <Button type="submit" variant={variant} className={className} disabled={pending}>{pending ? "Cerrando sesión..." : "Cerrar sesión"}</Button>
      <p aria-live="polite" className="text-sm text-destructive">{error}</p>
      {pending && <SessionOverlay message="Cerrando sesión..." />}
    </form>
  );
}
