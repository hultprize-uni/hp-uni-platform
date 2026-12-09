import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/session";
import { getAdminName } from "@/lib/queries/admin-profile";
import { AdminShell } from "@/components/admin/admin-shell";

export const metadata: Metadata = {
  title: {
    default: "Panel de administración | Hult Prize at UNI",
    template: "%s | Hult Prize at UNI",
  },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const user = await requireRole("ADMIN");
  const name = await getAdminName(user.authUserId, user.email);
  return (
    <AdminShell name={name} email={user.email}>
      {children}
    </AdminShell>
  );
}
