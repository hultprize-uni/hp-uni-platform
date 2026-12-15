import Link from "next/link";
import { Search } from "lucide-react";
import { TEAM_KINDS, TEAM_STATUSES, type TeamKind, type TeamStatusValue } from "@/lib/admin/team-review";
import { enrollmentsHref } from "./enrollments-url";
import { chipClass, FIELD } from "./ui";

const FILTER_LABELS: Record<TeamStatusValue, string> = {
  PENDIENTE: "Pendientes",
  ACEPTADA: "Admitidos",
  RECHAZADA: "Rechazados",
};

const KIND_LABELS: Record<TeamKind, string> = { equipos: "Equipos", individuales: "Individuales" };

type Props = {
  q: string;
  status: TeamStatusValue | null;
  kind: TeamKind | null;
  counts: Record<TeamStatusValue, number>;
  kindCounts: Record<TeamKind, number>;
  total: number;
};

/** Búsqueda por palabras clave (formulario GET, funciona sin JavaScript) y filtros por estado y por tipo. */
export function EnrollmentsFilters({ q, status, kind, counts, kindCounts, total }: Props) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
        <form action="/admin/inscripciones" method="get" role="search" className="relative w-full xl:max-w-sm">
          <label htmlFor="q" className="sr-only">
            Buscar por nombre, código o equipo
          </label>
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={q}
            maxLength={120}
            placeholder="Buscar por nombre, código o equipo"
            enterKeyHint="search"
            className={`${FIELD} pr-12`}
          />
          {status && <input type="hidden" name="estado" value={status} />}
          {kind && <input type="hidden" name="tipo" value={kind} />}
          <button
            type="submit"
            aria-label="Buscar"
            className="absolute right-0.5 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded text-white/65 transition-colors hover:text-white focus-visible:outline-offset-[-2px]!"
          >
            <Search aria-hidden="true" className="size-4" />
          </button>
        </form>

        <nav aria-label="Filtrar por estado" className="flex flex-wrap gap-2">
          {[null, ...TEAM_STATUSES].map((value) => {
            const active = value === status;
            return (
              <Link
                key={value ?? "todos"}
                href={enrollmentsHref({ q, estado: value, tipo: kind })}
                aria-current={active ? "true" : undefined}
                className={chipClass(active)}
              >
                {value ? FILTER_LABELS[value] : "Todos"}
                <span className="tabular-nums text-white/55">{value ? counts[value] : total}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <nav
        aria-label="Filtrar por tipo de inscripción"
        className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-full border border-white/15 p-1"
      >
        {[null, ...TEAM_KINDS].map((value) => {
          const active = value === kind;
          return (
            <Link
              key={value ?? "todas"}
              href={enrollmentsHref({ q, estado: status, tipo: value })}
              aria-current={active ? "true" : undefined}
              className={`inline-flex min-h-9 items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm transition-colors ${
                active ? "bg-brand-pink/20 text-white" : "text-white/70 hover:text-white"
              }`}
            >
              {value ? KIND_LABELS[value] : "Todas las inscripciones"}
              <span className="tabular-nums text-white/55">{value ? kindCounts[value] : total}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
