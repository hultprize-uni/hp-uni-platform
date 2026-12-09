import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/session";
import { getVisitMetrics } from "@/lib/queries/admin-metrics";
import { getEnrollmentStats } from "@/lib/queries/admin-teams";
import { listTeamsForReview } from "@/lib/queries/admin-team-list";
import { DashboardView } from "@/components/admin/dashboard-view";

export const metadata: Metadata = { title: "Métricas" };

const PENDING_SHOWN = 5;

export default async function DashboardPage() {
  await requireRole("ADMIN");
  const [visits, enrollments, pending] = await Promise.all([
    getVisitMetrics(),
    getEnrollmentStats(),
    listTeamsForReview({ status: "PENDIENTE" }),
  ]);
  return <DashboardView visits={visits} enrollments={enrollments} pending={pending.items.slice(0, PENDING_SHOWN)} />;
}
