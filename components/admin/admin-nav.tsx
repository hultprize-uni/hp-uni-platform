"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChartColumn, ChevronDown, FileText, Gavel, IdCard, LayoutTemplate, MessageCircle, Trophy, UserPlus, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { CMS_GROUPS, CMS_PATH, cmsHref } from "./cms/sections";

const SECTIONS = [
  { href: "/admin/dashboard", label: "Métricas", icon: ChartColumn },
  { href: CMS_PATH, label: "Contenido", icon: LayoutTemplate },
  { href: "/admin/inscripciones", label: "Inscripciones", icon: Users },
  { href: "/admin/matchmaking", label: "Formar equipos", icon: UserPlus },
  { href: "/admin/entregables", label: "Entregables", icon: FileText },
  { href: "/admin/scoring", label: "Puntajes", icon: Trophy },
  { href: "/admin/jurados", label: "Jurado", icon: Gavel },
  { href: "/admin/credenciales", label: "Credenciales", icon: IdCard },
  { href: "/admin/bot", label: "Bot", icon: MessageCircle },
] as const;

/**
 * Secciones del contenido, bajo su entrada del menú. Los grupos son rótulos con una línea y solo las secciones llevan
 * icono, para distinguir lo que se puede abrir. En el celular se llega a ellas desde la portada del CMS.
 */
function CmsSubnav({ pathname }: { pathname: string }) {
  return (
    <div className="pb-3 pl-3">
      {CMS_GROUPS.map(({ title, sections }, index) => (
        <div key={title} className="pt-4">
          <p id={`cms-grupo-${index}`} className="flex items-center gap-2.5 text-xs font-medium text-[#aaa2d6]">
            {title}
            <span aria-hidden="true" className="h-px flex-1 bg-[#6c639f]/50" />
          </p>
          <ul aria-labelledby={`cms-grupo-${index}`} className="mt-1.5">
            {sections.map(({ slug, label, icon: Icon }) => (
              <li key={slug}>
                <Link
                  href={cmsHref(slug)}
                  aria-current={pathname === cmsHref(slug) ? "page" : undefined}
                  className="group flex min-h-9 items-center gap-2.5 rounded px-2 text-[0.8125rem] text-white/75 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-offset-[-2px]! aria-[current=page]:bg-white/[0.07] aria-[current=page]:font-semibold aria-[current=page]:text-white"
                >
                  <Icon aria-hidden="true" className="size-4 shrink-0 text-white/50 transition-colors group-hover:text-white/80 group-aria-[current=page]:text-brand-pink-3" />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/** Secciones del panel: columna en pantallas anchas; en el celular se reparten en filas, todas a la vista. */
export function AdminNav() {
  const pathname = usePathname();
  // Las secciones del contenido se despliegan al entrar en él y se contraen al salir. Lo elegido con el botón vale solo
  // mientras no se cambie de sección del panel.
  const [cmsChoice, setCmsChoice] = useState<{ section: string; open: boolean }>();
  const section = pathname.split("/", 3).join("/");

  return (
    <nav aria-label="Secciones del panel">
      <ul className="flex flex-wrap gap-1 px-3 pb-2 lg:flex-col lg:flex-nowrap lg:pb-0">
        {SECTIONS.map(({ href, label, icon: Icon }) => {
          const currentPage = pathname === href;
          const active = currentPage || pathname.startsWith(`${href}/`);
          const isCms = href === CMS_PATH;
          const expanded = cmsChoice?.section === section ? cmsChoice.open : active;
          return (
            <li key={href} className="relative grow lg:grow-0">
              <Link
                href={href}
                onClick={() => setCmsChoice(undefined)}
                aria-current={currentPage ? "page" : active ? "location" : undefined}
                className={cn(
                  "flex min-h-11 items-center justify-center gap-1.5 rounded px-2 text-[0.8125rem] font-medium transition-colors focus-visible:outline-offset-[-2px]! lg:justify-start lg:gap-3 lg:px-3 lg:text-sm",
                  active ? "bg-brand-pink/15 text-white" : "text-white/65 hover:bg-white/5 hover:text-white",
                )}
              >
                <Icon aria-hidden="true" className={cn("size-4 max-[359px]:hidden lg:size-[1.15rem]", active && "text-brand-pink-3")} />
                {label}
              </Link>
              {isCms && (
                <>
                  <button
                    type="button"
                    onClick={() => setCmsChoice({ section, open: !expanded })}
                    aria-expanded={expanded}
                    aria-controls="cms-secciones"
                    aria-label="Secciones de Contenido"
                    title={expanded ? "Contraer" : "Expandir"}
                    className="absolute right-0 top-0 hidden size-11 place-items-center rounded text-white/60 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-offset-[-2px]! lg:grid"
                  >
                    <ChevronDown aria-hidden="true" className={cn("size-4 transition-transform duration-200", !expanded && "-rotate-90")} />
                  </button>
                  <div
                    id="cms-secciones"
                    inert={!expanded}
                    className={cn(
                      "hidden transition-[grid-template-rows,opacity] duration-200 ease-out lg:grid",
                      expanded ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0",
                    )}
                  >
                    <div className="min-h-0 overflow-hidden">
                      <CmsSubnav pathname={pathname} />
                    </div>
                  </div>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
