import type { Metadata } from "next";
import { JuryView } from "@/components/admin/jury/jury-view";
import { requireRole } from "@/lib/auth/session";
import { parseStage } from "@/lib/jurado/stages";
import { getStageBoard } from "@/lib/queries/jury-stages";

export const metadata: Metadata = { title: "Jurado" };

export default async function JuryAdminPage({ searchParams }: PageProps<"/admin/jurados">) {
  await requireRole("ADMIN");
  const { etapa } = await searchParams;
  return <JuryView board={await getStageBoard(parseStage(etapa) ?? "SEMIFINAL")} />;
}
