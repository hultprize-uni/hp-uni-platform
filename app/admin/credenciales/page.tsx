import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/session";
import { CredentialStudio } from "@/components/admin/credential-studio";

export const metadata: Metadata = { title: "Credenciales" };

export default async function CredentialsPage() {
  await requireRole("ADMIN");
  return <CredentialStudio />;
}
