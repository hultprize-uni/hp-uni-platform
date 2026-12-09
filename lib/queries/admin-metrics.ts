import "server-only";
import { prisma } from "../prisma.ts";
import { addDays, cumulativeSeries, fillDays, limaDay, weekdayAverages, type DayCount } from "../analytics/visits.ts";

// Métricas de visitas del dashboard de /admin (ADM-02). Cada página que las invoque debe llamar antes a
// requireRole("ADMIN").

export const WEEK_DAYS = 7;
export const GROWTH_DAYS = 30;
/** Ventana del promedio por día de la semana: cuatro semanas completas. */
export const WEEKDAY_DAYS = 28;

export type VisitMetrics = {
  /** Visitantes únicos desde el inicio del registro. */
  totalVisitors: number;
  /** Visitantes únicos de hoy (hora de Lima). */
  todayVisitors: number;
  /** Páginas vistas desde el inicio del registro. */
  totalViews: number;
  /** Visitantes por día de los últimos 7 días. */
  week: DayCount[];
  /** Suma de visitantes diarios de los 7 días anteriores a esa semana. */
  previousWeekVisitors: number;
  /** Promedio por día de la semana en las últimas cuatro semanas, de lunes a domingo. */
  weekdays: { label: string; average: number }[];
  /** Visitantes únicos acumulados por día en los últimos 30 días (ojiva). */
  growth: DayCount[];
  /** Fecha del primer registro, o null si aún no hay visitas. */
  since: string | null;
  today: string;
};

type CountRow = { day: string; count: number };

export async function getVisitMetrics(now: Date = new Date()): Promise<VisitMetrics> {
  const today = limaDay(now);
  const windowStart = addDays(today, -(WEEKDAY_DAYS - 1));
  const growthStart = addDays(today, -(GROWTH_DAYS - 1));

  const [totals, perDay, firstSeen, before, first] = await Promise.all([
    prisma.$queryRaw<{ visitors: number; views: number }[]>`
      SELECT COUNT(DISTINCT "visitorId")::int AS visitors, COALESCE(SUM("views"), 0)::int AS views FROM "site_visits"`,
    prisma.$queryRaw<CountRow[]>`
      SELECT "day"::text AS day, COUNT(*)::int AS count FROM "site_visits" WHERE "day" >= ${windowStart}::date GROUP BY "day"`,
    // Visitantes nuevos por día: cuenta a cada visitante una sola vez, el día de su primera visita.
    prisma.$queryRaw<CountRow[]>`
      SELECT first_day::text AS day, COUNT(*)::int AS count
      FROM (SELECT MIN("day") AS first_day FROM "site_visits" GROUP BY "visitorId") AS firsts
      WHERE first_day >= ${growthStart}::date GROUP BY first_day`,
    prisma.$queryRaw<{ count: number }[]>`
      SELECT COUNT(*)::int AS count
      FROM (SELECT MIN("day") AS first_day FROM "site_visits" GROUP BY "visitorId") AS firsts
      WHERE first_day < ${growthStart}::date`,
    prisma.$queryRaw<{ day: string | null }[]>`SELECT MIN("day")::text AS day FROM "site_visits"`,
  ]);

  const month = fillDays(perDay, today, WEEKDAY_DAYS);
  const week = month.slice(-WEEK_DAYS);
  const previousWeek = month.slice(-WEEK_DAYS * 2, -WEEK_DAYS);
  const since = first[0]?.day ?? null;
  return {
    totalVisitors: totals[0]?.visitors ?? 0,
    totalViews: totals[0]?.views ?? 0,
    todayVisitors: week[week.length - 1]?.count ?? 0,
    week,
    previousWeekVisitors: previousWeek.reduce((sum, row) => sum + row.count, 0),
    // Los días anteriores al primer registro no cuentan como días sin visitas.
    weekdays: weekdayAverages(since ? month.filter((row) => row.day >= since) : []),
    growth: cumulativeSeries(fillDays(firstSeen, today, GROWTH_DAYS), before[0]?.count ?? 0),
    since,
    today,
  };
}
