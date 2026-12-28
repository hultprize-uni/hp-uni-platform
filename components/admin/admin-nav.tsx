"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChartColumn, FileText, IdCard, LayoutTemplate, Trophy, UserPlus, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { CMS_GROUPS, CMS_PATH, cmsHref } from "./cms/sections";

const SECTIONS = [
  { href: "/admin/dashboard", label: "Métricas", icon: ChartColumn },
  { href: CMS_PATH, label: "Contenido", icon: LayoutTemplate },
  { href: "/admin/inscripciones", label: "Inscripciones", icon: Users },
  { href: "/admin/matchmaking", label: "Formar equipos", icon: UserPlus },
  { href: "/admin/entregables", label: "Entregables", icon: FileText },
  { href: "/admin/scoring", label: "Puntajes", icon: Trophy },
  { href: "/admin/credenciales", label: "Credenciales", icon: IdCard },
] as const;

/** Secciones del contenido, bajo su entrada del menú. En el celular se llega a ellas desde la portada del CMS. */
function CmsSubnav({ pathname }: { pathname: string }) {
  return (
    <div className="my-1 ml-[1.3rem] hidden border-l border-white/10 pl-3 lg:block">
      {CMS_GROUPS.map(({ title, sections }) => (
        <div key={title} className="pb-2">
          <p className="px-2 pb-1 pt-1.5 text-xs text-white/50">{title}</p>
          <ul>
            {sections.map(({ slug, label }) => (
              <li key={slug}>
                <Link
                  href={cmsHref(slug)}
                  aria-current={pathname === cmsHref(slug) ? "page" : undefined}
                  className="flex min-h-9 items-center rounded px-2 text-[0.8125rem] text-white/65 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-offset-[-2px]! aria-[current=page]:font-semibold aria-[current=page]:text-brand-pink-3"
                >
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

  return (
    <nav aria-label="Secciones del panel">
      <ul className="flex flex-wrap gap-1 px-3 pb-2 lg:flex-col lg:flex-nowrap lg:pb-0">
        {SECTIONS.map(({ href, label, icon: Icon }) => {
          const currentPage = pathname === href;
          const active = currentPage || pathname.startsWith(`${href}/`);
          return (
            <li key={href} className="grow lg:grow-0">
              <Link
                href={href}
                aria-current={currentPage ? "page" : active ? "location" : undefined}
                className={cn(
                  "flex min-h-11 items-center justify-center gap-1.5 rounded px-2 text-[0.8125rem] font-medium transition-colors focus-visible:outline-offset-[-2px]! lg:justify-start lg:gap-3 lg:px-3 lg:text-sm",
                  active ? "bg-brand-pink/15 text-white" : "text-white/65 hover:bg-white/5 hover:text-white",
                )}
              >
                <Icon aria-hidden="true" className={cn("size-4 max-[359px]:hidden lg:size-[1.15rem]", active && "text-brand-pink-3")} />
                {label}
              </Link>
              {href === CMS_PATH && active && <CmsSubnav pathname={pathname} />}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
