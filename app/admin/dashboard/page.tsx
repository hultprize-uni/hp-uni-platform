import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/session";
import { getVisitMetrics } from "@/lib/queries/admin-metrics";
import { getEnrollmentStats } from "@/lib/queries/admin-teams";
import { DashboardView } from "@/components/admin/dashboard-view";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  await requireRole("ADMIN");
  const [visits, enrollments] = await Promise.all([getVisitMetrics(), getEnrollmentStats()]);
  return <DashboardView visits={visits} enrollments={enrollments} />;
}
