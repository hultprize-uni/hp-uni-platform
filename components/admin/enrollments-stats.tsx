import type { EnrollmentStats } from "@/lib/queries/admin-teams";

export function EnrollmentsStats({ stats }: { stats: EnrollmentStats }) {
  const metrics = [
    { label: "Participantes inscritos", value: stats.participants, tone: "text-white" },
    { label: "Admitidos", value: stats.accepted, tone: "text-brand-cyan" },
    { label: "Rechazados", value: stats.rejected, tone: "text-brand-pink-3" },
    { label: "Equipos", value: stats.teams, tone: "text-white" },
  ];
  return (
    <section
      aria-label="Resumen de inscripciones"
      className="mt-8 grid grid-cols-2 divide-x divide-y divide-white/10 border-y border-white/10 sm:mt-10 sm:grid-cols-4 sm:divide-y-0"
    >
      <dl className="contents">
        {metrics.map((metric) => (
          <div
            className="flex items-center justify-between gap-2 px-4 py-4 odd:pl-0 sm:px-5 sm:py-5 sm:first:pl-0 sm:odd:pl-5"
            key={metric.label}
          >
            <dt className="text-xs leading-5 text-white/55 sm:text-sm">{metric.label}</dt>
            <dd className={`text-xl font-semibold tabular-nums ${metric.tone}`}>{metric.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
