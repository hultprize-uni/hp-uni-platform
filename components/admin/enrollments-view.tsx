import type { EnrollmentStats, TeamPage } from "@/lib/queries/admin-teams";
import type { TeamStatusValue } from "@/lib/admin/team-review";
import { EnrollmentsFilters } from "./enrollments-filters";
import { EnrollmentsPagination } from "./enrollments-pagination";
import { EnrollmentsStats } from "./enrollments-stats";
import { TeamRow } from "./team-row";

type Props = { stats: EnrollmentStats; result: TeamPage; q: string; status: TeamStatusValue | null };

/** Vista de la pestaña Inscripciones: presentacional, sin acceso a datos ni a la sesión. */
export function EnrollmentsView({ stats, result, q, status }: Props) {
  const pageCount = Math.max(Math.ceil(result.total / result.pageSize), 1);
  const filtered = Boolean(q || status);
  return (
    <main className="mx-auto w-full max-w-6xl px-5 pb-16 pt-10 sm:px-8 sm:pt-12">
      <section aria-labelledby="enrollments-title">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h1 id="enrollments-title" className="text-balance text-3xl font-bold leading-tight sm:text-4xl">
              Inscripciones
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-white/65 sm:text-base">
              Revisa cada postulación y decide si el equipo participa. Al aceptar, cada integrante recibe sus
              credenciales por correo.
            </p>
          </div>
          <p className="text-sm tabular-nums text-white/50">{stats.pending} pendientes de revisión</p>
        </div>
      </section>

      <EnrollmentsStats stats={stats} />

      <section aria-labelledby="teams-heading" className="mt-9 sm:mt-11">
        <h2 id="teams-heading" className="sr-only">
          Equipos y personas inscritas
        </h2>
        <EnrollmentsFilters q={q} status={status} />

        <p className="mt-5 text-sm tabular-nums text-white/50" aria-live="polite">
          {result.total} {result.total === 1 ? "resultado" : "resultados"}
          {q ? ` para "${q}"` : ""}
        </p>

        {result.items.length > 0 ? (
          <ul className="mt-3 space-y-3">
            {result.items.map((team) => (
              <li key={team.id}>
                <TeamRow team={team} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-3 rounded-xl border border-dashed border-white/15 bg-white/[0.02] px-6 py-12 text-center">
            <h3 className="text-base font-semibold">
              {filtered ? "Ninguna postulación coincide con la búsqueda" : "Aún no hay inscripciones"}
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-white/55">
              {filtered
                ? "Prueba con otras palabras clave o quita el filtro de estado."
                : "Cuando un equipo se inscriba desde la landing, aparecerá aquí para su revisión."}
            </p>
          </div>
        )}

        <EnrollmentsPagination page={result.page} pageCount={pageCount} q={q} status={status} />
      </section>
    </main>
  );
}
