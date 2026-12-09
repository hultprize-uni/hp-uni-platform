"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const TABS = [
  { href: "/admin/dashboard", label: "Dashboard" },
  { href: "/admin/inscripciones", label: "Inscripciones" },
  { href: "/admin/entregables", label: "Entregables" },
  { href: "/admin/scoring", label: "Scoring" },
  { href: "/admin/bootcamp", label: "Bootcamp" },
  { href: "/admin/aliados", label: "Aliados" },
  { href: "/admin/inicio", label: "Fotos del inicio" },
  { href: "/admin/ganadores", label: "Ganadores" },
] as const;

export function AdminNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Secciones del panel" className="border-b border-white/10">
      <ul className="mx-auto flex w-full max-w-6xl gap-1 overflow-x-auto px-5 sm:px-8">
        {TABS.map((tab) => {
          const active = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          const soon = "soon" in tab && tab.soon;
          return (
            <li key={tab.href} className="shrink-0">
              {soon ? (
                <span
                  aria-disabled="true"
                  className="flex min-h-11 items-center gap-2 px-3 text-sm font-medium text-white/30"
                >
                  {tab.label}
                  <span className=" border border-white/10 px-2 py-0.5 text-[0.65rem] text-white/40">
                    Próximamente
                  </span>
                </span>
              ) : (
                <Link
                  href={tab.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center border-b-2 px-3 text-sm font-medium transition-colors",
                    active
                      ? "border-brand-pink text-white"
                      : "border-transparent text-white/60 hover:text-white",
                  )}
                >
                  {tab.label}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
