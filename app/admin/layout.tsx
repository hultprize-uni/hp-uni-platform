import type { Metadata } from "next";
import { requireRole } from "@/lib/auth/session";
import { LogoutButton } from "@/components/auth/logout-button";
import { AdminNav } from "@/components/admin/admin-nav";
import { BrandLogo } from "@/components/brand-logo";

export const metadata: Metadata = {
  title: {
    default: "Panel de administración | Hult Prize at UNI",
    template: "%s | Hult Prize at UNI",
  },
  robots: { index: false, follow: false },
};

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  await requireRole("ADMIN");
  return (
    <div className="min-h-dvh bg-brand-ink text-white selection:bg-brand-pink selection:text-white">
      <header className="relative">
        <div className="mx-auto flex min-h-[72px] w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <div className="flex items-center gap-4">
            <BrandLogo />
            <span className="hidden rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs font-medium text-white/60 sm:inline-flex">
              Administración
            </span>
          </div>
          <LogoutButton />
        </div>
      </header>
      <AdminNav />
      {children}
    </div>
  );
}
