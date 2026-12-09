import { PageSkeleton } from "@/components/admin/page-skeleton";

export default function Loading() {
  return <PageSkeleton label="Cargando inscripciones…" stats={5} body="table" />;
}
