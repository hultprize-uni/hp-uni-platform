"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChartColumn, FileText, IdCard, Trophy, Users } from "lucide-react";
import { cn } from "@/lib/utils";

const SECTIONS = [
  { href: "/admin/dashboard", label: "Métricas", icon: ChartColumn },
  { href: "/admin/inscripciones", label: "Inscripciones", icon: Users },
  { href: "/admin/entregables", label: "Entregables", icon: FileText },
  { href: "/admin/scoring", label: "Puntajes", icon: Trophy },
  { href: "/admin/credenciales", label: "Credenciales", icon: IdCard },
] as const;

/** Secciones del panel: columna en pantallas anchas; en el celular se reparten en filas, todas a la vista. */
export function AdminNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Secciones del panel">
      <ul className="flex flex-wrap gap-1 px-3 pb-2 lg:flex-col lg:flex-nowrap lg:pb-0">
        {SECTIONS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href} className="grow lg:grow-0">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center justify-center gap-1.5 rounded px-2 text-[0.8125rem] font-medium transition-colors focus-visible:outline-offset-[-2px]! lg:justify-start lg:gap-3 lg:px-3 lg:text-sm",
                  active ? "bg-brand-pink/15 text-white" : "text-white/65 hover:bg-white/5 hover:text-white",
                )}
              >
                <Icon aria-hidden="true" className={cn("size-4 max-[359px]:hidden lg:size-[1.15rem]", active && "text-brand-pink-3")} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
