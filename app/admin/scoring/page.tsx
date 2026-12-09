import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/session";
import { getScoring } from "@/lib/queries/admin-deliverables";
import { ScoringView } from "@/components/admin/scoring-view";

export const metadata: Metadata = { title: "Puntajes" };

export default async function ScoringPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await requireRole("ADMIN");
  const { vista } = await searchParams;
  const filter = vista === "todos" || vista === "final" ? vista : "semifinal";
  return <ScoringView scoring={await getScoring()} filter={filter} />;
}
