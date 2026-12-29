"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { connectBotNumberAction } from "@/lib/actions/admin/bot";

export function ConnectForm() {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [pending, startTransition] = useTransition();

  function connect(event: React.FormEvent) {
    event.preventDefault();
    setResult(null);
    startTransition(async () => {
      const { success, message } = await connectBotNumberAction(pin);
      setResult({ ok: success, message });
      if (!success) return;
      setPin("");
      router.refresh();
    });
  }

  return (
    <form onSubmit={connect} className="mt-5 space-y-3">
      <label htmlFor="bot-pin" className="block text-sm text-white">PIN de 6 dígitos</label>
      <div className="flex flex-wrap gap-3">
        <input
          id="bot-pin"
          className="min-h-11 w-36 border border-white/25 bg-brand-ink px-3 text-white"
          inputMode="numeric"
          autoComplete="off"
          pattern="\d{6}"
          maxLength={6}
          title="Seis dígitos"
          required
          aria-describedby="bot-pin-ayuda"
          value={pin}
          onChange={(event) => setPin(event.target.value.replace(/\D/g, ""))}
        />
        <button type="submit" disabled={pending} className="min-h-11 bg-brand-pink px-5 font-semibold text-brand-ink disabled:opacity-60">
          {pending ? "Conectando…" : "Conectar número"}
        </button>
      </div>
      <p id="bot-pin-ayuda" className="text-sm text-white/75">
        Si el número ya tiene verificación en dos pasos, escribe ese PIN. Si no, elige uno nuevo. Guárdalo: aquí no se almacena y Meta lo pide para volver a conectar el número.
      </p>
      {result && <p role={result.ok ? "status" : "alert"} className={result.ok ? "text-sm text-brand-cyan" : "text-sm text-brand-pink-3"}>{result.message}</p>}
    </form>
  );
}
