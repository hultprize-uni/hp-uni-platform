import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { TeamStatusValue } from "@/lib/admin/team-review";
import { enrollmentsHref } from "./enrollments-url";

type Props = { page: number; pageCount: number; pageSize: number; total: number; q: string; status: TeamStatusValue | null };

export function EnrollmentsPagination({ page, pageCount, pageSize, total, q, status }: Props) {
  if (pageCount <= 1) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return (
    <nav aria-label="Paginación" className="mt-6 flex items-center justify-between gap-3">
      {page > 1 ? (
        <Link
          href={enrollmentsHref({ q, estado: status, page: page - 1 })}
          className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-white/15 px-4 text-sm hover:bg-white/5"
        >
          <ChevronLeft aria-hidden="true" className="size-4" />
          Anterior
        </Link>
      ) : (
        <span />
      )}
      <span className="text-sm tabular-nums text-white/50">
        {from}–{to} de {total}
      </span>
      {page < pageCount ? (
        <Link
          href={enrollmentsHref({ q, estado: status, page: page + 1 })}
          className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-white/15 px-4 text-sm hover:bg-white/5"
        >
          Siguiente
          <ChevronRight aria-hidden="true" className="size-4" />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
