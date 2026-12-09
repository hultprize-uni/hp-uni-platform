import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/session";
import { getDeliverablesOverview } from "@/lib/queries/admin-deliverables";
import { DeliverablesOverview } from "@/components/admin/deliverables-overview";

export const metadata: Metadata = { title: "Entregables" };

export default async function DeliverablesPage() {
  await requireRole("ADMIN");
  return <DeliverablesOverview slots={await getDeliverablesOverview()} />;
}
