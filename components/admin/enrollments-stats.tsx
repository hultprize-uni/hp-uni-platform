import type { EnrollmentStats } from "@/lib/queries/admin-teams";
import { StatCard } from "./stat-card";

export function EnrollmentsStats({ stats }: { stats: EnrollmentStats }) {
  return (
    <dl
      aria-label="Resumen de inscripciones"
      className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5 [&>*:last-child]:col-span-2 sm:[&>*:last-child]:col-span-1"
    >
      <StatCard label="Inscritos" value={stats.participants} />
      <StatCard label="Admitidos" value={stats.accepted} tone="success" />
      <StatCard label="Rechazados" value={stats.rejected} tone="danger" />
      <StatCard label="Pendientes" value={stats.pending} tone="warning" />
      <StatCard label="Equipos" value={stats.teams} />
    </dl>
  );
}
