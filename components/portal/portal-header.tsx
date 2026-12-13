"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoutButton } from "@/components/auth/logout-button";
import { Avatar } from "@/components/admin/avatar";
import { PORTAL_LINKS } from "@/lib/portal/nav";
import { cn } from "@/lib/utils";

type Props = { name: string; firstName: string };

/** Barra superior del portal: identidad, secciones y sesión. En pantallas angostas las secciones pasan a una fila propia. */
export function PortalHeader({ name, firstName }: Props) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-(--hp-sidebar)/95 backdrop-blur supports-[backdrop-filter]:bg-(--hp-sidebar)/80">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-4 px-4 sm:px-8">
        <Link href="/portal" className="flex min-w-0 items-center gap-3" aria-label="Portal de participantes, ir al inicio">
          <Image
            src="/logos/ef-hult-uni-degradado.png"
            alt=""
            width={381}
            height={258}
            priority
            className="h-9 w-auto shrink-0 object-contain"
          />
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-sm font-semibold">Hult Prize at UNI</span>
            <span className="block truncate text-xs text-white/55">Portal de participantes</span>
          </span>
        </Link>

        <nav aria-label="Secciones del portal" className="ml-4 hidden md:block">
          <PortalLinks pathname={pathname} />
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <div className="flex items-center gap-2.5 rounded-full bg-white/[0.05] py-1 pl-1 pr-3">
            <Avatar name={name} className="size-8 text-xs" />
            <span className="hidden max-w-28 truncate text-sm font-medium sm:block">
              <span className="sr-only">Sesión iniciada como </span>
              {firstName}
            </span>
          </div>
          <LogoutButton iconOnly />
        </div>
      </div>

      <nav aria-label="Secciones del portal" className="border-t border-white/10 md:hidden">
        <div className="mx-auto w-full max-w-6xl overflow-x-auto px-3 py-2 [scrollbar-width:none]">
          <PortalLinks pathname={pathname} />
        </div>
      </nav>
    </header>
  );
}

function PortalLinks({ pathname }: { pathname: string }) {
  return (
    <ul className="flex items-center gap-1">
      {PORTAL_LINKS.map(({ href, label, exact }) => {
        const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <li key={href} className="shrink-0">
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex min-h-10 items-center rounded-full px-3 text-sm font-medium transition-colors sm:px-4",
                active ? "bg-brand-pink/15 text-white" : "text-white/65 hover:bg-white/5 hover:text-white",
              )}
            >
              {label}
              {active && (
                <span aria-hidden="true" className="absolute inset-x-4 -bottom-px h-0.5 rounded-full bg-brand-pink" />
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
