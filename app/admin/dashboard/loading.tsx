import { PageSkeleton } from "@/components/admin/page-skeleton";

export default function Loading() {
  return <PageSkeleton label="Cargando las métricas…" stats={4} body="charts" />;
}
