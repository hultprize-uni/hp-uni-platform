import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/session";
import { isWithinDeadline, parseDeadline } from "@/lib/deliverables/rules";
import { getDeliverablesOverview } from "@/lib/queries/admin-deliverables";
import { DeliverablesOverview } from "@/components/admin/deliverables-overview";

export const metadata: Metadata = { title: "Entregables" };

export default async function DeliverablesPage() {
  await requireRole("ADMIN");
  const slots = await getDeliverablesOverview();
  const deadline = parseDeadline(process.env.DELIVERABLES_DEADLINE);
  return (
    <DeliverablesOverview
      slots={slots}
      deadline={deadline?.toISOString() ?? null}
      closed={!isWithinDeadline(new Date(), deadline)}
    />
  );
}
