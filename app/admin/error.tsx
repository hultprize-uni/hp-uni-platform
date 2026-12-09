"use client";

import { BUTTON } from "@/components/admin/ui";

// Error al cargar una página del panel (por ejemplo, la base de datos no responde). Se ofrece reintentar.
export default function AdminError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto w-full max-w-xl px-5 py-20 text-center sm:px-8">
      <h1 className="text-balance text-2xl font-bold">No pudimos cargar esta página</h1>
      <p className="mt-3 text-pretty text-sm leading-6 text-white/65">
        Puede ser un problema momentáneo de conexión con la base de datos. Inténtalo nuevamente; si persiste,
        avisa al equipo de TI.
      </p>
      <button type="button" onClick={reset} className={`${BUTTON.primary} mt-6`}>
        Reintentar
      </button>
    </main>
  );
}
