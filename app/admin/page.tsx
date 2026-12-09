import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/session";

// La pestaña de inicio del panel es el Dashboard.
export default async function AdminPage() {
  await requireRole("ADMIN");
  redirect("/admin/dashboard");
}
