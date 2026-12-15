import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/session";
import { getEnrollmentStats } from "@/lib/queries/admin-teams";
import { listTeamsForReview } from "@/lib/queries/admin-team-list";
import { parseTeamKind, parseTeamStatus } from "@/lib/admin/team-review";
import { EnrollmentsView } from "@/components/admin/enrollments-view";

export const metadata: Metadata = { title: "Inscripciones" };

type SearchParams = { [key: string]: string | string[] | undefined };

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function EnrollmentsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireRole("ADMIN");
  const params = await searchParams;
  const q = first(params.q).trim().slice(0, 120);
  const status = parseTeamStatus(first(params.estado));
  const kind = parseTeamKind(first(params.tipo));
  const requestedPage = Number.parseInt(first(params.page), 10);

  const [stats, result] = await Promise.all([
    getEnrollmentStats(),
    listTeamsForReview({ search: q, status, kind, page: Number.isFinite(requestedPage) ? requestedPage : 1 }),
  ]);

  return <EnrollmentsView stats={stats} result={result} q={q} status={status} kind={kind} />;
}
