import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { homeValues } from "@/lib/cms/home-content";
import { getBootcampDetails, getHomeContentRecord, listPartners, listTimelineEvents } from "@/lib/queries/public";
import { formatDay } from "@/components/admin/format";
import { PageHeader } from "@/components/admin/page-header";
import { cmsHref, LANDING_SECTIONS, SEASON_SECTIONS } from "@/components/admin/cms/sections";
import { PAGE, pillClass, SURFACE, type Tone } from "@/components/admin/ui";
import motion from "@/components/admin/motion.module.css";

export const metadata: Metadata = { title: "Contenido" };

type Summary = { count: number; unit: string; note: string; tone: Tone };

const limaDay = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima", dateStyle: "short" });

export default async function CmsHomePage() {
  await requireRole("ADMIN");
  const [events, { details }, partners, home] = await Promise.all([
    listTimelineEvents(),
    getBootcampDetails(),
    listPartners({ includeExamples: true }),
    getHomeContentRecord(),
  ]);

  const today = limaDay.format(new Date());
  const next = events
    .filter((event) => (event.endDate ?? event.date).slice(0, 10) >= today)
    .sort((a, b) => a.date.localeCompare(b.date))[0];
  const noSpeaker = details.sessions.filter((session) => !session.speakers).length;
  const noLogo = partners.filter((partner) => !partner.logoUrl).length;
  const open = homeValues(home.content).registrationOpen;

  const summaries: Record<keyof typeof SEASON_SECTIONS, Summary> = {
    cronograma: {
      count: events.length,
      unit: events.length === 1 ? "hito" : "hitos",
      note: next ? `Próximo: ${formatDay(next.date.slice(0, 10))}` : "Sin fechas próximas",
      tone: next ? "info" : "warning",
    },
    bootcamp: {
      count: details.sessions.length,
      unit: details.sessions.length === 1 ? "sesión" : "sesiones",
      note: noSpeaker ? `${noSpeaker} sin ponente` : "Ponentes completos",
      tone: noSpeaker ? "warning" : "success",
    },
    aliados: {
      count: partners.length,
      unit: partners.length === 1 ? "entidad" : "entidades",
      note: noLogo ? `${noLogo} sin logo` : "Logos completos",
      tone: noLogo ? "warning" : "success",
    },
  };

  return (
    <main className={`${PAGE} ${motion.enter}`}>
      <PageHeader title="Contenido" description="Edita lo que se publica en la web. Los cambios se ven apenas los guardas." />

      <section aria-labelledby="edicion" className="mt-8">
        <h2 id="edicion" className="text-lg font-semibold">Edición en curso</h2>
        <ul className="mt-3 grid gap-3 md:grid-cols-3">
          {Object.entries(SEASON_SECTIONS).map(([key, { slug, label, icon: Icon }]) => {
            const { count, unit, note, tone } = summaries[key as keyof typeof SEASON_SECTIONS];
            return (
              <li key={slug} className="grid">
                <Link href={cmsHref(slug)} className={`${SURFACE} group flex flex-col p-4 transition-colors hover:border-white/30`}>
                  <span className="flex items-center gap-2.5 font-semibold">
                    <Icon aria-hidden="true" className="size-[1.15rem] text-brand-pink-3" />
                    {label}
                    <ArrowRight aria-hidden="true" className="ml-auto size-4 text-white/50 transition-colors group-hover:text-white" />
                  </span>
                  <span className="mt-5 flex flex-wrap items-end justify-between gap-2">
                    <span className="text-sm text-white/65">
                      <span className="mr-1.5 text-3xl font-semibold tabular-nums tracking-tight text-white">{count}</span>
                      {unit}
                    </span>
                    <span className={pillClass(tone)}>{note}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="landing" className="mt-10">
        <h2 id="landing" className="text-lg font-semibold">Página de inicio</h2>
        <p className="mt-1 text-sm text-white/60">En el mismo orden en que se recorre la landing.</p>
        <ul className={`${SURFACE} mt-3 divide-y divide-white/10 overflow-hidden`}>
          {Object.values(LANDING_SECTIONS).map(({ slug, label, description, icon: Icon }) => (
            <li key={slug}>
              <Link
                href={cmsHref(slug)}
                className="group flex items-center gap-4 px-4 py-4 transition-colors hover:bg-white/[0.03] focus-visible:outline-offset-[-2px]! sm:px-5"
              >
                <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded bg-white/5">
                  <Icon className="size-[1.15rem] text-white/75" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-x-3 gap-y-1 font-semibold">
                    {label}
                    {slug === "portada" && (
                      <span className={pillClass(open ? "success" : "neutral")}>{open ? "Inscripciones abiertas" : "Inscripciones cerradas"}</span>
                    )}
                  </span>
                  <span className="mt-0.5 block text-sm leading-5 text-white/60">{description}</span>
                </span>
                <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-white/50 transition-colors group-hover:text-white" />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
