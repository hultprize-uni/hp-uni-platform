import Link from "next/link";
import { Search } from "lucide-react";
import { TEAM_STATUSES, type TeamStatusValue } from "@/lib/admin/team-review";
import { enrollmentsHref } from "./enrollments-url";
import { chipClass, FIELD } from "./ui";

const FILTER_LABELS: Record<TeamStatusValue, string> = {
  PENDIENTE: "Pendientes",
  ACEPTADA: "Admitidos",
  RECHAZADA: "Rechazados",
};

type Props = { q: string; status: TeamStatusValue | null; counts: Record<TeamStatusValue, number>; total: number };

/** Búsqueda por palabras clave (formulario GET, funciona sin JavaScript) y filtro por estado. */
export function EnrollmentsFilters({ q, status, counts, total }: Props) {
  return (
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
              href={enrollmentsHref({ q, estado: value })}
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
  );
}
