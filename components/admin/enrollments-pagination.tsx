import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { TeamStatusValue } from "@/lib/admin/team-review";
import { enrollmentsHref } from "./enrollments-url";
import { BUTTON } from "./ui";

type Props = { page: number; pageCount: number; shown: number; total: number; q: string; status: TeamStatusValue | null };

/** Pie de la lista: cuántos equipos se ven del total y el cambio de página. */
export function EnrollmentsPagination({ page, pageCount, shown, total, q, status }: Props) {
  return (
    <nav aria-label="Paginación" className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <p className="text-sm tabular-nums text-white/60" aria-live="polite">
        Mostrando {shown} de {total} {total === 1 ? "equipo" : "equipos"}
        {q ? ` para "${q}"` : ""}
      </p>
      {pageCount > 1 && (
        <div className="flex gap-2">
          {page > 1 && (
            <Link href={enrollmentsHref({ q, estado: status, page: page - 1 })} className={BUTTON.secondary}>
              <ChevronLeft aria-hidden="true" />
              Anterior
            </Link>
          )}
          {page < pageCount && (
            <Link href={enrollmentsHref({ q, estado: status, page: page + 1 })} className={BUTTON.secondary}>
              Siguiente
              <ChevronRight aria-hidden="true" />
            </Link>
          )}
        </div>
      )}
    </nav>
  );
}
