import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/session";

// La pestaña de inicio del panel es Inscripciones; el dashboard de métricas llegará después.
export default async function AdminPage() {
  await requireRole("ADMIN");
  redirect("/admin/inscripciones");
}
