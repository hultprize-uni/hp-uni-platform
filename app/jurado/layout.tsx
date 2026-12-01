import type { Metadata } from "next";

import { LogoutButton } from "@/components/auth/logout-button";
import { requireRole } from "@/lib/auth/session";

export const metadata: Metadata = {
  title: {
    default: "Jurado | Hult Prize at UNI",
    template: "%s | Hult Prize at UNI",
  },
  robots: { index: false, follow: false },
};

export default async function JuradoLayout({ children }: LayoutProps<"/jurado">) {
  await requireRole("JURADO");

  return (
    <div className="min-h-dvh bg-brand-ink text-white selection:bg-brand-pink selection:text-white">
      <div className="mx-auto flex w-full max-w-6xl justify-end px-5 pt-4 sm:px-8">
        <LogoutButton />
      </div>
      {children}
    </div>
  );
}
