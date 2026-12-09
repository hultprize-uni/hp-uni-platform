"use client";

import { useEffect, useRef } from "react";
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

/** Secciones del panel: columna en pantallas anchas y fila desplazable en el celular. */
export function AdminNav() {
  const pathname = usePathname();
  const listRef = useRef<HTMLUListElement>(null);

  // En el celular la fila se desplaza: la sección abierta queda siempre a la vista.
  useEffect(() => {
    listRef.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [pathname]);

  return (
    <nav aria-label="Secciones del panel">
      <ul
        ref={listRef}
        className="flex gap-1 overflow-x-auto px-3 pb-2 [scrollbar-width:none] lg:flex-col lg:overflow-visible lg:pb-0"
      >
        {SECTIONS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href} className="shrink-0">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded px-3 text-sm font-medium transition-colors focus-visible:outline-offset-[-2px]!",
                  active ? "bg-brand-pink/15 text-white" : "text-white/65 hover:bg-white/5 hover:text-white",
                )}
              >
                <Icon aria-hidden="true" className={cn("size-[1.15rem]", active && "text-brand-pink-3")} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
