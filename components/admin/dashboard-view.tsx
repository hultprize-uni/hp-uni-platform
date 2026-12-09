import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { percentChange } from "@/lib/analytics/visits";
import type { VisitMetrics } from "@/lib/queries/admin-metrics";
import type { EnrollmentStats, TeamRowView } from "@/lib/queries/admin-teams";
import { Avatar } from "./avatar";
import { GrowthChart, WeekdayChart } from "./dashboard-charts";
import { formatDate, formatDay } from "./format";
import { PageHeader } from "./page-header";
import { StatCard } from "./stat-card";
import { BUTTON, PAGE, SURFACE } from "./ui";
import motion from "./motion.module.css";

type Props = {
  visits: VisitMetrics;
  enrollments: EnrollmentStats;
  /** Postulaciones pendientes más recientes. */
  pending: TeamRowView[];
};

/** Vista de la pestaña Métricas (ADM-02): presentacional, sin acceso a datos ni a la sesión. */
export function DashboardView({ visits, enrollments, pending }: Props) {
  const weekTotal = visits.week.reduce((sum, row) => sum + row.count, 0);
  const change = percentChange(weekTotal, visits.previousWeekVisitors);
  const conversion =
    visits.totalVisitors > 0
      ? `${((enrollments.participants / visits.totalVisitors) * 100).toLocaleString("es-PE", { maximumFractionDigits: 1 })} %`
      : "—";
  const waiting = enrollments.teamsByStatus.PENDIENTE;
  const from = visits.growth[0]?.day ?? visits.today;

  return (
    <main className={`${PAGE} ${motion.enter}`}>
      <PageHeader title="Métricas de la landing" description={`Del ${formatDay(from)} al ${formatDay(visits.today)}, en hora de Lima.`} />

      <dl className="mt-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          label="Visitantes totales"
          value={visits.totalVisitors}
          hint={change === null ? `${weekTotal} en los últimos 7 días` : `${change > 0 ? "+" : ""}${change}% vs. semana anterior`}
          hintTone={change === null || change === 0 ? "muted" : change > 0 ? "success" : "danger"}
        />
        <StatCard label="Inscritos" value={enrollments.participants} hint={`${enrollments.accepted} ya admitidos`} />
        <StatCard label="Equipos formados" value={enrollments.teams} hint="de 1 a 4 integrantes" />
        <StatCard label="Tasa de conversión" value={conversion} hint="de visita a inscripción" />
      </dl>

      {visits.totalVisitors === 0 && (
        <p role="status" className={`${SURFACE} mt-3 px-4 py-3 text-sm leading-6 text-white/70`}>
          Aún no hay visitas registradas. El conteo empieza con la primera persona que abra una página pública del
          sitio; los paneles y el login no se cuentan.
        </p>
      )}

      <div className="mt-3 grid gap-3 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section aria-labelledby="growth-title" className={`${SURFACE} p-4 sm:p-5`}>
          <h2 id="growth-title" className="text-lg font-semibold">
            Crecimiento del público
          </h2>
          <p className="mt-1 text-sm text-white/60">Visitantes únicos acumulados en los últimos 30 días.</p>
          <div className="mt-8">
            <GrowthChart data={visits.growth} />
          </div>
        </section>
        <section aria-labelledby="week-title" className={`${SURFACE} p-4 sm:p-5`}>
          <h2 id="week-title" className="text-lg font-semibold">
            Visitantes por día
          </h2>
          <p className="mt-1 text-sm text-white/60">Promedio de las últimas 4 semanas.</p>
          <div className="mt-4">
            <WeekdayChart data={visits.weekdays} />
          </div>
        </section>
      </div>

      <section aria-labelledby="pending-title" className={`${SURFACE} mt-3`}>
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
          <h2 id="pending-title" className="text-lg font-semibold">
            Equipos por revisar
          </h2>
          {waiting > 0 && (
            <Link href="/admin/inscripciones?estado=PENDIENTE" className={BUTTON.secondary}>
              Revisar {waiting === 1 ? "la postulación" : `las ${waiting} postulaciones`}
              <ArrowRight aria-hidden="true" />
            </Link>
          )}
        </div>
        {pending.length === 0 ? (
          <p className="border-t border-white/10 px-4 py-6 text-sm text-white/65 sm:px-5">
            No hay postulaciones pendientes. Las nuevas inscripciones aparecen aquí.
          </p>
        ) : (
          <ul className="divide-y divide-white/10 border-t border-white/10">
            {pending.map((team) => {
              const leader = team.members.find((member) => member.isLeader) ?? team.members[0];
              return (
                <li key={team.id}>
                  <Link
                    href={`/admin/inscripciones/${team.id}`}
                    className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-white/[0.04] focus-visible:outline-offset-[-2px]! sm:px-5"
                  >
                    <Avatar name={team.name} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{team.name}</span>
                      <span className="block truncate text-xs text-white/55">
                        {leader?.name ?? "Sin integrantes"} · {team.members.length}{" "}
                        {team.members.length === 1 ? "integrante" : "integrantes"}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm tabular-nums text-white/60">{formatDate(team.registeredAt)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {visits.since && (
        <p className="mt-6 text-xs text-white/50">
          Registro de visitas activo desde el {formatDate(`${visits.since}T12:00:00Z`)}. Cada visitante se cuenta una vez
          por día mediante una cookie anónima.
        </p>
      )}
    </main>
  );
}
