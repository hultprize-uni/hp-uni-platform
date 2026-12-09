import type { ReactNode } from "react";

/** Encabezado de cada sección: título, explicación breve y acciones de la página. */
export function PageHeader({ title, description, actions }: { title: string; description: ReactNode; actions?: ReactNode }) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-balance text-3xl font-bold leading-tight tracking-tight">{title}</h1>
        <p className="mt-2 max-w-2xl text-pretty text-sm leading-6 text-white/65">{description}</p>
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </header>
  );
}
