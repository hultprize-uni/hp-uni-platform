// Utilidades puras del portal del participante. Sin acceso a datos ni a Next, para probarlas con node --test.

/** Primer nombre para el saludo; conserva nombres compuestos solo cuando el primero es muy corto. */
export function firstName(fullName: string | null | undefined): string {
  const words = (fullName ?? "").trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "participante";
  const [first, second] = words;
  const word = first.length <= 2 && second ? `${first} ${second}` : first;
  return word.charAt(0).toLocaleUpperCase("es-PE") + word.slice(1).toLocaleLowerCase("es-PE");
}

export type TimeLeft = { days: number; hours: number; minutes: number; closed: boolean };

/** Tiempo restante hasta el cierre, redondeado hacia abajo; `closed` indica que el plazo ya terminó. */
export function timeLeft(targetIso: string, now: Date = new Date()): TimeLeft {
  const target = Date.parse(targetIso);
  const total = Number.isFinite(target) ? target - now.getTime() : 0;
  if (total <= 0) return { days: 0, hours: 0, minutes: 0, closed: true };
  return {
    days: Math.floor(total / 86_400_000),
    hours: Math.floor((total / 3_600_000) % 24),
    minutes: Math.floor((total / 60_000) % 60),
    closed: false,
  };
}

/** Frase corta del plazo para el encabezado ("Faltan 3 días", "Cierra hoy", "El plazo ya cerró"). */
export function deadlineSentence(targetIso: string | null, now: Date = new Date()): string {
  if (!targetIso) return "";
  const left = timeLeft(targetIso, now);
  if (left.closed) return "El plazo de entrega ya cerró.";
  if (left.days >= 2) return `Faltan ${left.days} días para el cierre.`;
  if (left.days === 1) return "Falta 1 día para el cierre.";
  if (left.hours >= 1) return `Cierra hoy: faltan ${left.hours} ${left.hours === 1 ? "hora" : "horas"}.`;
  return "Cierra en menos de una hora.";
}

export type PortalEvent = { id: string; title: string; description: string; date: string };

/** Próximos hitos del cronograma: los que aún no terminaron, del más cercano al más lejano. */
export function upcomingEvents<T extends { date: string; endDate: string | null }>(events: readonly T[], now: Date, limit: number): T[] {
  return events
    .filter((event) => Date.parse(event.endDate ?? event.date) >= now.getTime())
    .sort((a, b) => Date.parse(a.date) - Date.parse(b.date))
    .slice(0, limit);
}
