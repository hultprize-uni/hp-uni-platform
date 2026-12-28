import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { TeamKind, TeamStatusValue } from "@/lib/admin/team-review";
import { enrollmentsHref } from "./enrollments-url";
import { BUTTON } from "./ui";

type Props = {
  page: number;
  pageCount: number;
  shown: number;
  total: number;
  q: string;
  status: TeamStatusValue | null;
  kind: TeamKind | null;
};

// Sin filtro, la lista mezcla equipos y personas que aún no tienen uno: el término común es «inscripciones».
function unit(kind: TeamKind | null, total: number): string {
  if (kind === "individuales") return total === 1 ? "inscripción individual" : "inscripciones individuales";
  if (kind === "equipos") return total === 1 ? "equipo" : "equipos";
  return total === 1 ? "inscripción" : "inscripciones";
}

/** Pie de la lista: cuántas inscripciones se ven del total y el cambio de página. */
export function EnrollmentsPagination({ page, pageCount, shown, total, q, status, kind }: Props) {
  return (
    <nav aria-label="Paginación" className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <p className="text-sm tabular-nums text-white/60" aria-live="polite">
        Mostrando {shown} de {total} {unit(kind, total)}
        {q ? ` para "${q}"` : ""}
      </p>
      {pageCount > 1 && (
        <div className="flex gap-2">
          {page > 1 && (
            <Link href={enrollmentsHref({ q, estado: status, tipo: kind, page: page - 1 })} className={BUTTON.secondary}>
              <ChevronLeft aria-hidden="true" />
              Anterior
            </Link>
          )}
          {page < pageCount && (
            <Link href={enrollmentsHref({ q, estado: status, tipo: kind, page: page + 1 })} className={BUTTON.secondary}>
              Siguiente
              <ChevronRight aria-hidden="true" />
            </Link>
          )}
        </div>
      )}
    </nav>
  );
}
