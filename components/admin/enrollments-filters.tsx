import Link from "next/link";
import { Search } from "lucide-react";
import { TEAM_STATUSES, type TeamStatusValue } from "@/lib/admin/team-review";
import { cn } from "@/lib/utils";
import { enrollmentsHref } from "./enrollments-url";

/** Búsqueda por palabras clave (formulario GET, funciona sin JavaScript) y filtro por estado. */
const FILTER_LABELS: Record<TeamStatusValue, string> = {
  PENDIENTE: "Pendientes",
  ACEPTADA: "Aceptadas",
  RECHAZADA: "Rechazadas",
};

type Props = { q: string; status: TeamStatusValue | null; counts: Record<TeamStatusValue, number>; total: number };

export function EnrollmentsFilters({ q, status, counts, total }: Props) {
  return (
    <>
      <form action="/admin/inscripciones" method="get" role="search" className="flex gap-3">
        <div className="relative flex-1">
          <label htmlFor="q" className="sr-only">
            Buscar por equipo, nombre, correo o código
          </label>
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/40" />
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={q}
            maxLength={120}
            placeholder="Buscar equipos o personas"
            className="h-11 w-full rounded-lg border border-white/15 bg-white/[0.03] pl-10 pr-3 text-sm text-white outline-none transition-colors placeholder:text-white/50 focus-visible:border-brand-pink focus-visible:ring-3 focus-visible:ring-brand-pink/30"
          />
        </div>
        {status && <input type="hidden" name="estado" value={status} />}
        <button
          type="submit"
          className="min-h-11 shrink-0 rounded-lg bg-brand-pink px-5 text-sm font-semibold text-brand-ink transition-colors hover:bg-brand-pink-2"
        >
          Buscar
        </button>
      </form>

      <nav aria-label="Filtrar por estado" className="mt-4 flex flex-wrap gap-2">
        {[null, ...TEAM_STATUSES].map((value) => {
          const active = value === status;
          return (
            <Link
              key={value ?? "todas"}
              href={enrollmentsHref({ q, estado: value })}
              aria-current={active ? "true" : undefined}
              className={cn(
                "inline-flex min-h-9 items-center rounded-full border px-4 text-sm transition-colors",
                active
                  ? "border-brand-pink bg-brand-pink/15 text-white"
                  : "border-white/15 text-white/65 hover:border-white/30 hover:text-white",
              )}
            >
              {value ? FILTER_LABELS[value] : "Todas"}
              <span className="ml-2 tabular-nums text-white/50">{value ? counts[value] : total}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
