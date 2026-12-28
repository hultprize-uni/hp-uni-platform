import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import motion from "../motion.module.css";
import { PageHeader } from "../page-header";
import { getImageFrame, type ImageFrameName } from "./image-frames";
import { BUTTON, PAGE, SURFACE } from "../ui";
import { CMS_PATH, type CmsSection } from "./sections";

/** Página de una sección del CMS: ruta de navegación, encabezado y enlace a la vista pública. */
export function CmsPage({ section, children }: { section: CmsSection; children: ReactNode }) {
  return (
    <main className={`${PAGE} ${motion.enter}`}>
      <nav aria-label="Ruta de navegación" className="mb-3">
        <ol className="flex items-center gap-1.5 text-sm text-white/60">
          <li>
            <Link href={CMS_PATH} className="inline-flex min-h-9 items-center hover:text-white">
              Contenido
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="size-4" />
          </li>
          <li aria-current="page" className="min-w-0 truncate text-white">
            {section.label}
          </li>
        </ol>
      </nav>
      <PageHeader
        title={section.label}
        description={section.description}
        actions={
          <a href={section.live} target="_blank" rel="noopener" className={BUTTON.secondary}>
            Ver en la web
            <ExternalLink aria-hidden="true" />
            <span className="sr-only">(se abre en otra pestaña)</span>
          </a>
        }
      />
      <div className="mt-6 grid gap-4">{children}</div>
    </main>
  );
}

/** Bloque de contenido con título; agrupa los campos y las piezas de una misma parte de la web. */
export function CmsPanel({ title, description, action, children }: { title: string; description?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className={`${SURFACE} min-w-0 overflow-hidden`}>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-(--hp-panel-head) px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <h2 className="text-base font-semibold">{title}</h2>
          {description && <p className="mt-0.5 text-sm leading-5 text-white/60">{description}</p>}
        </div>
        {action}
      </header>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

/** Separa, dentro de un bloque, los textos de las piezas que se editan una a una. */
export function CmsPieces({ title, frame, action, children }: {
  title: string;
  /** Presente si las piezas llevan foto: las muestra en cuadrícula e indica la medida recomendada. */
  frame?: ImageFrameName;
  action?: ReactNode;
  children: ReactNode;
}) {
  const size = frame && getImageFrame(frame);
  return (
    <div className="[&:not(:first-child)]:mt-6 [&:not(:first-child)]:border-t [&:not(:first-child)]:border-white/10 [&:not(:first-child)]:pt-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-medium text-white/70">{title}</h3>
          {size && <p className="mt-0.5 text-xs text-white/60">Medida recomendada: {size.width} × {size.height} px</p>}
        </div>
        {action}
      </div>
      <ul className={cn(frame ? "grid grid-cols-[repeat(auto-fill,minmax(min(100%,13rem),1fr))] gap-3" : "divide-y divide-white/10")}>{children}</ul>
    </div>
  );
}
