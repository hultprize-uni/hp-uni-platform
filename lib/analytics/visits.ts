// Lógica pura del registro de visitas (ADM-02): sin acceso a datos para poder probarla con facilidad.

export const VISITOR_COOKIE = "hp_vid";
export const VISITOR_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;
/** Tope de páginas vistas por visitante y día: evita que un script infle las cifras de un solo identificador. */
export const MAX_VIEWS_PER_DAY = 500;

const TIME_ZONE = "America/Lima";
const dayFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Día calendario en hora de Lima con formato AAAA-MM-DD. */
export function limaDay(date: Date): string {
  return dayFormat.format(date);
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isVisitorId = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|monitor|uptime|curl|wget|python-requests|facebookexternalhit/i;
export const isBot = (userAgent: string | null): boolean => !userAgent || BOT.test(userAgent);

const PRIVATE_PREFIXES = ["/admin", "/jurado", "/portal", "/login", "/logout", "/auth", "/api"];

/** Solo se cuentan las páginas públicas; los paneles y el login quedan fuera de las métricas. */
export function isTrackablePath(path: unknown): path is string {
  if (typeof path !== "string" || !path.startsWith("/") || path.length > 200) return false;
  return !PRIVATE_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

export type DayCount = { day: string; count: number };

/** Suma `delta` días a un día AAAA-MM-DD (calendario, sin depender de la zona horaria). */
export function addDays(day: string, delta: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + delta);
  return date.toISOString().slice(0, 10);
}

/** Últimos `days` días terminando en `today`, con 0 en los días sin visitas. */
export function fillDays(rows: DayCount[], today: string, days: number): DayCount[] {
  const byDay = new Map(rows.map((row) => [row.day, row.count]));
  return Array.from({ length: days }, (_, index) => {
    const day = addDays(today, index - (days - 1));
    return { day, count: byDay.get(day) ?? 0 };
  });
}

/** Serie acumulada (ojiva): parte del total previo a la ventana y suma los visitantes nuevos de cada día. */
export function cumulativeSeries(newPerDay: DayCount[], baseline: number): DayCount[] {
  let running = baseline;
  return newPerDay.map((row) => {
    running += row.count;
    return { day: row.day, count: running };
  });
}

/**
 * Tope del eje vertical: múltiplo de 4 para que las cuatro divisiones del gráfico sean enteras, ajustado a
 * la magnitud del dato (sin dejar más de un tercio del eje vacío en valores grandes) y de al menos 4.
 */
export function niceMax(value: number): number {
  if (value <= 4) return 4;
  const quarter = value / 4;
  const unit = Math.max(1, 10 ** Math.floor(Math.log10(quarter)) / 5);
  return Math.ceil(quarter / unit) * unit * 4;
}

export const WEEKDAY_LABELS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"] as const;

/** Promedio de visitantes por día de la semana (de lunes a domingo), redondeado a entero. */
export function weekdayAverages(days: DayCount[]): { label: string; average: number }[] {
  const totals = WEEKDAY_LABELS.map(() => ({ sum: 0, count: 0 }));
  for (const { day, count } of days) {
    // getUTCDay devuelve 0 para el domingo; aquí la semana empieza el lunes.
    const index = (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;
    totals[index].sum += count;
    totals[index].count += 1;
  }
  return totals.map((total, index) => ({
    label: WEEKDAY_LABELS[index],
    average: total.count ? Math.round(total.sum / total.count) : 0,
  }));
}

/** Variación porcentual entre dos periodos; null cuando no hay base para compararlos. */
export function percentChange(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}
