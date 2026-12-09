import { LogoutButton } from "@/components/auth/logout-button";
import Image from "next/image";
import { AdminNav } from "./admin-nav";

/** Marco del panel: identidad de marca, sesión activa y navegación. Presentacional. */
export function AdminShell({ email, children }: { email: string | null; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-brand-ink text-white selection:bg-brand-pink selection:text-brand-ink">
      <a
        href="#contenido"
        className="sr-only z-50 bg-brand-pink px-4 py-2 text-sm font-semibold text-brand-ink focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Ir al contenido
      </a>
      <header>
        <div className="mx-auto flex min-h-[72px] w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-3 sm:px-8">
          <div className="flex items-center gap-4">
            <Image
              src="/logos/ef-hult-uni-degradado.png"
              alt="Hult Prize at UNI 2027"
              width={381}
              height={258}
              priority
              className="h-12 w-auto object-contain"
            />
            <span className="hidden border-l border-white/15 pl-4 text-sm font-medium text-white/60 sm:inline">
              Administración
            </span>
          </div>
          <div className="flex items-center gap-3">
            {email && (
              <p className="hidden max-w-[16rem] truncate text-sm text-white/50 md:block" title={email}>
                <span className="sr-only">Sesión iniciada como </span>
                {email}
              </p>
            )}
            <LogoutButton variant="outline" className="min-h-10 rounded-none border-white/20 bg-transparent px-4 text-white hover:bg-white/5" />
          </div>
        </div>
      </header>
      <AdminNav />
      <div id="contenido" tabIndex={-1} className="outline-none">
        {children}
      </div>
    </div>
  );
}
