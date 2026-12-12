import Link from "next/link";
import { Download } from "lucide-react";
import type { EnrollmentStats, TeamPage } from "@/lib/queries/admin-teams";
import type { TeamKind, TeamStatusValue } from "@/lib/admin/team-review";
import { EnrollmentsFilters } from "./enrollments-filters";
import { EnrollmentsPagination } from "./enrollments-pagination";
import { EnrollmentsStats } from "./enrollments-stats";
import { enrollmentsHref } from "./enrollments-url";
import { PageHeader } from "./page-header";
import { TeamCard } from "./team-card";
import { TeamTable } from "./team-table";
import { BUTTON, PAGE, SURFACE } from "./ui";
import motion from "./motion.module.css";

type Props = {
  stats: EnrollmentStats;
  result: TeamPage;
  q: string;
  status: TeamStatusValue | null;
  kind: TeamKind | null;
};

/** Vista de la pestaña Inscripciones (ADM-03): presentacional, sin acceso a datos ni a la sesión. */
export function EnrollmentsView({ stats, result, q, status, kind }: Props) {
  const pageCount = Math.max(Math.ceil(result.total / result.pageSize), 1);
  const filtered = Boolean(q || status || kind);
  const exportQuery = enrollmentsHref({ q, estado: status, tipo: kind }).replace("/admin/inscripciones", "/admin/inscripciones/exportar");
  return (
    <main className={`${PAGE} ${motion.enter}`}>
      <PageHeader
        title="Inscripciones"
        description="Revisa cada postulación y admite o rechaza. Al admitir se envía el correo de bienvenida a cada integrante."
        actions={
          // Es una descarga, por eso se usa un enlace normal y no la navegación del enrutador.
          <a href={exportQuery} download className={BUTTON.secondary}>
            Exportar CSV
            <Download aria-hidden="true" />
          </a>
        }
      />

      <EnrollmentsStats stats={stats} />

      <section aria-labelledby="teams-heading" className="mt-6">
        <h2 id="teams-heading" className="sr-only">
          Equipos y personas inscritas
        </h2>
        <EnrollmentsFilters
          q={q}
          status={status}
          kind={kind}
          counts={stats.teamsByStatus}
          kindCounts={stats.teamsByKind}
          total={stats.teams}
        />

        {result.items.length > 0 ? (
          <div className={`${SURFACE} mt-4 overflow-hidden`}>
            <div className="hidden xl:block">
              <TeamTable teams={result.items} />
            </div>
            <ul className="divide-y divide-white/10 border-b border-white/10 xl:hidden">
              {result.items.map((team, index) => (
                <li key={team.id} style={{ "--i": index } as React.CSSProperties} className={motion.row}>
                  <TeamCard team={team} />
                </li>
              ))}
            </ul>
            <EnrollmentsPagination
              page={result.page}
              pageCount={pageCount}
              shown={result.items.length}
              total={result.total}
              q={q}
              status={status}
              kind={kind}
            />
          </div>
        ) : (
          <div className={`${SURFACE} mt-4 px-6 py-12 text-center`}>
            <h3 className="text-base font-semibold">
              {filtered ? "Ninguna postulación coincide con la búsqueda" : "Aún no hay inscripciones"}
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-white/65">
              {filtered
                ? "Prueba con otras palabras clave o quita los filtros."
                : "Cuando un equipo se inscriba desde la landing, aparecerá aquí para su revisión."}
            </p>
            {filtered && (
              <Link href={enrollmentsHref({})} className={`${BUTTON.secondary} mt-5`}>
                Limpiar búsqueda y filtros
              </Link>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
