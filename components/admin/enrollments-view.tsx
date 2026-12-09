import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { EnrollmentStats, TeamPage } from "@/lib/queries/admin-teams";
import type { TeamStatusValue } from "@/lib/admin/team-review";
import { EnrollmentsFilters } from "./enrollments-filters";
import { EnrollmentsPagination } from "./enrollments-pagination";
import { EnrollmentsStats } from "./enrollments-stats";
import { enrollmentsHref } from "./enrollments-url";
import { TeamCard } from "./team-card";
import { TeamTable } from "./team-table";
import motion from "./motion.module.css";

type Props = { stats: EnrollmentStats; result: TeamPage; q: string; status: TeamStatusValue | null };

/** Vista de la pestaña Inscripciones: presentacional, sin acceso a datos ni a la sesión. */
export function EnrollmentsView({ stats, result, q, status }: Props) {
  const pageCount = Math.max(Math.ceil(result.total / result.pageSize), 1);
  const filtered = Boolean(q || status);
  const pendingTeams = stats.teamsByStatus.PENDIENTE;
  return (
    <main className={`${motion.enter} mx-auto w-full max-w-6xl px-5 pb-20 pt-10 sm:px-8 sm:pt-12`}>
      <section aria-labelledby="enrollments-title">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 id="enrollments-title" className="text-balance text-3xl font-bold leading-tight sm:text-4xl">
              Inscripciones
            </h1>
            <p className="mt-3 max-w-xl text-pretty text-sm leading-6 text-white/65 sm:text-base">
              Revisa cada postulación y decide si el equipo participa. Al aceptar, cada integrante recibe sus
              credenciales por correo.
            </p>
          </div>
          {pendingTeams > 0 && status !== "PENDIENTE" && (
            <Link
              href={enrollmentsHref({ estado: "PENDIENTE" })}
              className="inline-flex min-h-11 shrink-0 items-center gap-2 border border-brand-yellow/40 bg-brand-yellow/10 px-4 text-sm font-semibold text-brand-yellow transition-colors hover:bg-brand-yellow/15"
            >
              {pendingTeams} {pendingTeams === 1 ? "equipo espera" : "equipos esperan"} revisión
              <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          )}
        </div>
      </section>

      <EnrollmentsStats stats={stats} />

      <section aria-labelledby="teams-heading" className="mt-9 sm:mt-11">
        <h2 id="teams-heading" className="sr-only">
          Equipos y personas inscritas
        </h2>
        <EnrollmentsFilters q={q} status={status} counts={stats.teamsByStatus} total={stats.teams} />

        <p className="mt-5 text-sm tabular-nums text-white/55" aria-live="polite">
          {result.total} {result.total === 1 ? "resultado" : "resultados"}
          {q ? ` para "${q}"` : ""}
        </p>

        {result.items.length > 0 ? (
          <>
            <div className="mt-3 hidden lg:block">
              <TeamTable teams={result.items} />
            </div>
            <ul className="mt-3 space-y-3 lg:hidden">
              {result.items.map((team, index) => (
                <li key={team.id} style={{ "--i": index } as React.CSSProperties} className={motion.row}>
                  <TeamCard team={team} />
                </li>
              ))}
            </ul>
          </>
        ) : (
          <div className="mt-3 border border-dashed border-white/15 bg-white/[0.02] px-6 py-12 text-center">
            <h3 className="text-base font-semibold">
              {filtered ? "Ninguna postulación coincide con la búsqueda" : "Aún no hay inscripciones"}
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-white/60">
              {filtered
                ? "Prueba con otras palabras clave o quita los filtros."
                : "Cuando un equipo se inscriba desde la landing, aparecerá aquí para su revisión."}
            </p>
            {filtered && (
              <Link
                href={enrollmentsHref({})}
                className="mt-5 inline-flex min-h-11 items-center border border-white/20 px-5 text-sm font-medium hover:bg-white/5"
              >
                Limpiar búsqueda y filtros
              </Link>
            )}
          </div>
        )}

        <EnrollmentsPagination
          page={result.page}
          pageCount={pageCount}
          pageSize={result.pageSize}
          total={result.total}
          q={q}
          status={status}
        />
      </section>
    </main>
  );
}
