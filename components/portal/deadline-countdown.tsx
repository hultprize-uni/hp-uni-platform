"use client";

import { useEffect, useState } from "react";
import { timeLeft, type TimeLeft } from "@/lib/portal/format";

const UNITS: { key: "days" | "hours" | "minutes"; label: string }[] = [
  { key: "days", label: "días" },
  { key: "hours", label: "horas" },
  { key: "minutes", label: "min" },
];

/** Cuenta regresiva al cierre del plazo. Se calcula en el navegador para no fijar la hora del servidor. */
export function DeadlineCountdown({ targetIso }: { targetIso: string }) {
  const [left, setLeft] = useState<TimeLeft | null>(null);

  useEffect(() => {
    const update = () => setLeft(timeLeft(targetIso));
    const first = window.setTimeout(update, 0);
    const interval = window.setInterval(update, 30_000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(interval);
    };
  }, [targetIso]);

  return (
    <div role="timer" aria-label="Tiempo restante para el cierre de la entrega" className="grid grid-cols-3 gap-2">
      {UNITS.map(({ key, label }) => (
        <div key={key} className="rounded border border-white/10 bg-black/25 px-2 py-2.5 text-center">
          <span className="block text-2xl font-semibold tabular-nums leading-none sm:text-3xl">
            {left ? String(left[key]).padStart(2, "0") : "--"}
          </span>
          <span className="mt-1.5 block text-[0.7rem] uppercase tracking-wider text-white/55">{label}</span>
        </div>
      ))}
    </div>
  );
}
