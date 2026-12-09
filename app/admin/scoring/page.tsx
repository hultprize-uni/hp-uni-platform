import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/session";
import { getScoring } from "@/lib/queries/admin-deliverables";
import { ScoringView } from "@/components/admin/scoring-view";

export const metadata: Metadata = { title: "Scoring" };

export default async function ScoringPage() {
  await requireRole("ADMIN");
  return <ScoringView scoring={await getScoring()} />;
}
