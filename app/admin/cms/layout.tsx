import { requireRole } from "@/lib/auth/session";
import { CmsToastProvider } from "@/components/admin/cms/toast";

export default async function CmsLayout({ children }: LayoutProps<"/admin/cms">) {
  await requireRole("ADMIN");
  return <CmsToastProvider>{children}</CmsToastProvider>;
}
