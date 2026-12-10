import Image from "next/image";
import Link from "next/link";
import { LogoutButton } from "@/components/auth/logout-button";
import { AdminNav } from "./admin-nav";
import { Avatar } from "./avatar";
import { OutcomeProvider } from "./outcome-dialog";
import theme from "./theme.module.css";

type Props = { name: string; email: string | null; children: React.ReactNode };

/** Marco del panel: identidad de marca, navegación lateral y sesión activa. Presentacional. */
export function AdminShell({ name, email, children }: Props) {
  return (
    <div className={`${theme.shell} min-h-dvh bg-brand-ink text-white lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)]`}>
      <a
        href="#contenido"
        className="sr-only z-50 rounded bg-brand-pink px-4 py-2 text-sm font-semibold text-brand-ink focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Ir al contenido
      </a>

      <header className="border-b border-white/10 bg-(--hp-sidebar) lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:overflow-y-auto lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between gap-3 px-4 py-3 lg:py-5">
          <Link href="/admin/dashboard" className="flex min-w-0 items-center gap-3">
            <Image
              src="/logos/ef-hult-uni-degradado.png"
              alt=""
              width={381}
              height={258}
              priority
              className="h-10 w-auto object-contain"
            />
            <span className="min-w-0">
              <span className="block truncate text-sm font-semibold">Hult Prize at UNI</span>
              <span className="block text-xs text-white/55">Panel de directiva</span>
            </span>
          </Link>
          <div className="lg:hidden">
            <LogoutButton iconOnly />
          </div>
        </div>

        <AdminNav />

        <div className="mt-auto hidden p-3 lg:block">
          <div className="flex items-center gap-3 rounded bg-(--hp-panel) p-2.5">
            <Avatar name={name} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium" title={email ?? undefined}>
                <span className="sr-only">Sesión iniciada como </span>
                {name}
              </p>
              <p className="text-xs text-white/55">Directiva</p>
            </div>
            <LogoutButton iconOnly />
          </div>
        </div>
      </header>

      <div id="contenido" tabIndex={-1} className="min-w-0 outline-none">
        <OutcomeProvider>{children}</OutcomeProvider>
      </div>
    </div>
  );
}
