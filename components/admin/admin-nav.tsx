"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { CMS_ADMIN_PATH, CMS_SECTIONS } from "./cms-sections";

const TABS = [
  { href: "/admin/dashboard", label: "Dashboard" },
  { href: CMS_ADMIN_PATH, label: "CMS de la landing" },
  { href: "/admin/inscripciones", label: "Inscripciones" },
  { href: "/admin/entregables", label: "Entregables" },
  { href: "/admin/scoring", label: "Scoring" },
] as const;

export function AdminNav() {
  const pathname = usePathname();
  const cmsEditor = CMS_SECTIONS.some(({ href }) => pathname === href);

  return (
    <>
      <nav aria-label="Secciones del panel" className="border-b border-white/10">
        <ul className="mx-auto flex w-full max-w-6xl gap-1 overflow-x-auto px-5 sm:px-8">
          {TABS.map((tab) => {
            const currentPage = pathname === tab.href;
            const active = currentPage || pathname.startsWith(`${tab.href}/`)
              || (tab.href === CMS_ADMIN_PATH && cmsEditor);
            return (
              <li key={tab.href} className="shrink-0">
                <Link
                  href={tab.href}
                  aria-current={currentPage ? "page" : active ? "location" : undefined}
                  className={cn(
                    "flex min-h-11 items-center border-b-2 px-3 text-sm font-medium transition-colors",
                    active
                      ? "border-brand-pink text-white"
                      : "border-transparent text-white/60 hover:text-white",
                  )}
                >
                  {tab.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {cmsEditor && (
        <nav aria-label="Secciones del CMS" className="border-b border-white/10">
          <ul className="mx-auto flex w-full max-w-6xl flex-wrap gap-x-1 px-5 sm:px-8">
            {CMS_SECTIONS.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={pathname === href ? "page" : undefined}
                  className="flex min-h-11 items-center px-3 text-sm text-white/70 hover:text-white aria-[current=page]:font-semibold aria-[current=page]:text-brand-cyan"
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </>
  );
}
