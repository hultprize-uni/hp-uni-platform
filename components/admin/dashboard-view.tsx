import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { VisitMetrics } from "@/lib/queries/admin-metrics";
import type { EnrollmentStats } from "@/lib/queries/admin-teams";
import { GrowthChart, VisitsBarChart } from "./dashboard-charts";
import { formatDate } from "./format";
import motion from "./motion.module.css";

type Props = { visits: VisitMetrics; enrollments: EnrollmentStats };

function Metric({ label, value, hint }: { label: string; value: number; hint?: string }) {
  return (
    <div className="px-4 py-4 odd:pl-0 sm:px-5 sm:py-5 sm:first:pl-0 sm:odd:pl-5">
      <dt className="text-xs leading-5 text-white/55 sm:text-sm">{label}</dt>
      <dd className="mt-1 flex items-baseline gap-2">
        <span className="text-2xl font-semibold tabular-nums text-white">{value.toLocaleString("es-PE")}</span>
        {hint && <span className="text-xs text-white/45">{hint}</span>}
      </dd>
    </div>
  );
}

/** Vista de la pestaña Dashboard (ADM-02): presentacional, sin acceso a datos ni a la sesión. */
export function DashboardView({ visits, enrollments }: Props) {
  const empty = visits.totalVisitors === 0;
  const pending = enrollments.teamsByStatus.PENDIENTE;
  return (
    <main className={`${motion.enter} mx-auto w-full max-w-6xl px-5 pb-20 pt-10 sm:px-8 sm:pt-12`}>
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-balance text-3xl font-bold leading-tight sm:text-4xl">Dashboard</h1>
          <p className="mt-3 max-w-xl text-pretty text-sm leading-6 text-white/65 sm:text-base">
            Visitas al sitio e inscripciones del concurso, con los días en hora de Lima.
          </p>
        </div>
        {pending > 0 && (
          <Link
            href="/admin/inscripciones?estado=PENDIENTE"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 border border-brand-yellow/40 bg-brand-yellow/10 px-4 text-sm font-semibold text-brand-yellow transition-colors hover:bg-brand-yellow/15"
          >
            {pending} {pending === 1 ? "equipo espera" : "equipos esperan"} revisión
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        )}
      </div>

      <section aria-label="Resumen" className="mt-8 border-y border-white/10 sm:mt-10">
        <dl className="grid grid-cols-2 divide-x divide-white/10 sm:grid-cols-4 [&>div:nth-child(n+3)]:border-t [&>div:nth-child(n+3)]:border-white/10 sm:[&>div:nth-child(n+3)]:border-t-0">
          <Metric label="Visitantes del sitio" value={visits.totalVisitors} hint={`${visits.todayVisitors} hoy`} />
          <Metric label="Páginas vistas" value={visits.totalViews} />
          <Metric label="Inscripciones" value={enrollments.teams} hint={enrollments.teams === 1 ? "equipo" : "equipos"} />
          <Metric label="Participantes" value={enrollments.participants} hint={`${enrollments.accepted} admitidos`} />
        </dl>
      </section>

      {empty && (
        <p role="status" className="mt-6 border border-white/10 bg-white/[0.03] px-4 py-3 text-sm leading-6 text-white/70">
          Aún no hay visitas registradas. El conteo empieza con la primera persona que abra una página pública del
          sitio; los paneles y el login no se cuentan.
        </p>
      )}

      <div className="mt-10 grid gap-x-10 gap-y-12 lg:grid-cols-2">
        <section aria-labelledby="week-title">
          <h2 id="week-title" className="text-lg font-semibold">
            Visitantes por día
          </h2>
          <p className="mt-1 text-sm text-white/55">Últimos 7 días. Hoy aparece en rosa.</p>
          <div className="mt-6">
            <VisitsBarChart data={visits.week} />
          </div>
        </section>
        <section aria-labelledby="growth-title">
          <h2 id="growth-title" className="text-lg font-semibold">
            Crecimiento del público
          </h2>
          <p className="mt-1 text-sm text-white/55">Visitantes únicos acumulados en los últimos 30 días.</p>
          <div className="mt-6">
            <GrowthChart data={visits.growth} />
          </div>
        </section>
      </div>

      {visits.since && (
        <p className="mt-10 text-xs text-white/40">
          Registro de visitas activo desde el {formatDate(`${visits.since}T12:00:00Z`)}. Cada visitante se cuenta una
          vez por día mediante una cookie anónima.
        </p>
      )}
    </main>
  );
}
