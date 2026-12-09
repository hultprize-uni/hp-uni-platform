"use client";

import { useEffect } from "react";
import { GOOGLE_CHANNEL, type GoogleResult } from "@/lib/auth/google";

/** Avisa el resultado a la pantalla de acceso y cierra la ventana emergente. */
export function GoogleReturn({ result }: { result: GoogleResult }) {
  useEffect(() => {
    const channel = new BroadcastChannel(GOOGLE_CHANNEL);
    channel.postMessage(result);
    channel.close();
    // Si el acceso se hizo en la misma pestaña, el navegador ignora el cierre y la navegación continúa aquí.
    window.close();
    const timer = setTimeout(
      () => window.location.replace(result === "ok" ? "/admin" : `/login/admin?google=${result}`),
      400,
    );
    return () => clearTimeout(timer);
  }, [result]);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-brand-ink px-5 text-center text-white">
      <p role="status" className="text-sm text-white/70">
        Volviendo a Hult Prize at UNI...
      </p>
    </main>
  );
}
