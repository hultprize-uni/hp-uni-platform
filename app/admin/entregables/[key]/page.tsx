import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Search } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { findSlot } from "@/lib/deliverables/rules";
import { getSubmissions } from "@/lib/queries/admin-deliverables";
import { SubmissionsList } from "@/components/admin/submissions-list";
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

  return (
    <main className={`${motion.enter} mx-auto w-full max-w-5xl px-5 pb-20 pt-8 sm:px-8 sm:pt-10`}>
      <nav aria-label="Ruta de navegación">
        <ol className="flex items-center gap-1.5 text-sm text-white/55">
          <li>
            <Link href="/admin/entregables" className="inline-flex min-h-9 items-center hover:text-white">
              Entregables
            </Link>
          </li>
          <li aria-hidden="true">
            <ChevronRight className="size-4" />
          </li>
          <li aria-current="page" className="min-w-0 truncate text-white/80">
            {slot.title}
          </li>
        </ol>
      </nav>

      <h1 className="mt-4 text-balance text-3xl font-bold leading-tight sm:text-4xl">{slot.title}</h1>
      <p className="mt-3 max-w-prose text-pretty text-sm leading-6 text-white/65 sm:text-base">{slot.description}</p>
      <p className="mt-3 text-sm tabular-nums text-white/55">
        {q ? `${rows.length} resultados` : `${submitted} de ${rows.length} entregaron`} · {graded} calificados
      </p>

      <form action={`/admin/entregables/${slot.key}`} role="search" className="mt-6 flex gap-3">
        <div className="relative flex-1">
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-white/45" />
          <label htmlFor="q" className="sr-only">
            Buscar equipos o personas
          </label>
          <input
            id="q"
            name="q"
            defaultValue={q}
            placeholder="Buscar equipos o personas"
            maxLength={120}
            className="h-11 w-full border border-white/15 bg-white/[0.04] pl-9 pr-3 text-base text-white outline-none transition-colors placeholder:text-white/40 hover:border-white/25 focus-visible:border-brand-pink focus-visible:bg-white/[0.07] focus-visible:outline-none!"
          />
        </div>
        <button
          type="submit"
          className="min-h-11 bg-brand-pink px-5 text-sm font-semibold text-brand-ink transition-colors hover:bg-brand-pink-2"
        >
          Buscar
        </button>
        {q && (
          <Link
            href={`/admin/entregables/${slot.key}`}
            className="inline-flex min-h-11 items-center border border-white/20 px-4 text-sm text-white/80 transition-colors hover:bg-white/5"
          >
            Limpiar
          </Link>
        )}
      </form>

      <SubmissionsList rows={rows} slotKey={slot.key} filtered={Boolean(q)} />
    </main>
  );
}
