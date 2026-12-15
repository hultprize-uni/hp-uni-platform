import type { Metadata } from "next";
import { PortalHeader } from "@/components/portal/portal-header";
import theme from "@/components/admin/theme.module.css";
import { requireRole } from "@/lib/auth/session";
import { firstName } from "@/lib/portal/format";
import { getPortalUser } from "@/lib/portal/user";

export const metadata: Metadata = {
  title: {
    default: "Portal de participantes | Hult Prize at UNI",
    template: "%s | Hult Prize at UNI",
  },
  robots: { index: false, follow: false },
};

export default async function PortalLayout({ children }: LayoutProps<"/portal">) {
  const session = await requireRole("POSTULANTE");
  const user = await getPortalUser(session.authUserId);
  const name = user?.name ?? session.email ?? "Participante";

  return (
    <div className={`${theme.shell} min-h-dvh bg-brand-ink text-white`}>
      <a
        href="#contenido"
        className="sr-only z-50 rounded bg-brand-pink px-4 py-2 text-sm font-semibold text-brand-ink focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Ir al contenido
      </a>
      <PortalHeader name={name} firstName={firstName(name)} />
      <main id="contenido" tabIndex={-1} className="mx-auto w-full max-w-6xl px-4 pb-16 pt-8 outline-none sm:px-8 sm:pt-10">
        {children}
      </main>
    </div>
  );
}
