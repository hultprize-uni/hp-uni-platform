import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Eye, Search } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { DELIVERABLE_SLOTS, findSlot, SLOT_SHORT_TITLES } from "@/lib/deliverables/rules";
import { getSubmissions } from "@/lib/queries/admin-deliverables";
import { SubmissionsList } from "@/components/admin/submissions-list";
import { PageHeader } from "@/components/admin/page-header";
import { BUTTON, FIELD, PAGE } from "@/components/admin/ui";
import motion from "@/components/admin/motion.module.css";

export const metadata: Metadata = { title: "Entregable" };

type SearchParams = { [key: string]: string | string[] | undefined };
const first = (value: string | string[] | undefined): string => (Array.isArray(value) ? value[0] : value) ?? "";

export default async function DeliverableDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ key: string }>;
  searchParams: Promise<SearchParams>;
}) {
  await requireRole("ADMIN");
  const { key } = await params;
  const slot = findSlot(key);
  if (!slot) notFound();
  const q = first((await searchParams).q).trim().slice(0, 120);
  const rows = await getSubmissions(slot, q);

  const submitted = rows.filter((row) => row.submission).length;
  const graded = rows.filter((row) => row.submission?.grade !== null && row.submission?.grade !== undefined).length;
  const number = DELIVERABLE_SLOTS.findIndex((item) => item.key === slot.key) + 1;
  const name = SLOT_SHORT_TITLES[slot.key];

  return (
    <main className={`${PAGE} ${motion.enter}`}>
      <nav aria-label="Ruta de navegación" className="mb-3">
        <ol className="flex items-center gap-1.5 text-sm text-white/60">
          <li>
            <Link href="/admin/entregables" className="inline-flex min-h-9 items-center hover:text-white">
              Entregables
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="size-4" />
          </li>
          <li aria-current="page" className="min-w-0 truncate text-white">
            E{number} {name}
          </li>
        </ol>
      </nav>

      <PageHeader title={name} description={`Entregable ${number}. ${slot.description}`} />

      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center">
        <form action={`/admin/entregables/${slot.key}`} role="search" className="relative w-full lg:max-w-sm">
          <label htmlFor="q" className="sr-only">
            Buscar por equipo, integrante o código
          </label>
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Buscar por equipo, integrante o código"
            maxLength={120}
            enterKeyHint="search"
            className={`${FIELD} pr-12`}
          />
          <button
            type="submit"
            aria-label="Buscar"
            className="absolute right-0.5 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded text-white/65 transition-colors hover:text-white focus-visible:outline-offset-[-2px]!"
          >
            <Search aria-hidden="true" className="size-4" />
          </button>
        </form>
        <p className="text-sm tabular-nums text-white/60" aria-live="polite">
          {q
            ? `${rows.length} ${rows.length === 1 ? "resultado" : "resultados"} para "${q}"`
            : `${submitted} de ${rows.length} equipos entregaron · ${graded} calificados`}
        </p>
        {q && (
          <Link href={`/admin/entregables/${slot.key}`} className={BUTTON.ghost}>
            Limpiar búsqueda
          </Link>
        )}
      </div>

      <SubmissionsList rows={rows} slotKey={slot.key} filtered={Boolean(q)} />

      <p className="mt-4 flex items-start gap-2 text-sm text-white/55">
        <Eye aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        Al guardar, la nota se publica en la pestaña Entregables del portal del equipo.
      </p>
    </main>
  );
}
