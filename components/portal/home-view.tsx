import Link from "next/link";
import { ArrowRight, BookOpen, CalendarDays, Check, FileText, Trophy, Upload, Users, type LucideIcon } from "lucide-react";
import { BUTTON, pillClass, SURFACE, type Tone } from "@/components/admin/ui";
import { deadlineSentence } from "@/lib/portal/format";
import { DeadlineCountdown } from "./deadline-countdown";
import motion from "./portal.module.css";
import { SectionTitle } from "./section-title";

export type HomeDeliverable = {
  key: string;
  title: string;
  status: "PENDIENTE" | "SUBIDO" | "RECIBIDO";
  reviewStatus: "SIN_REVISAR" | "VALIDO" | "OBSERVADO";
};

export type HomeEvent = { id: string; title: string; description: string; date: string };

export type HomeData = {
  firstName: string;
  teamName: string;
  memberCount: number;
  deliverables: HomeDeliverable[];
  deadlineIso: string | null;
  isOpen: boolean;
  phaseLabel: string;
  basesLabel: string;
  events: HomeEvent[];
  now: Date;
};

// Los hitos del cronograma se guardan a medianoche UTC; en hora de Lima retrocederían un día.
const DAY = new Intl.DateTimeFormat("es-PE", { day: "numeric", timeZone: "UTC" });
const MONTH = new Intl.DateTimeFormat("es-PE", { month: "short", timeZone: "UTC" });
const LONG = new Intl.DateTimeFormat("es-PE", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", timeZone: "America/Lima" });

const STATUS: Record<HomeDeliverable["status"], { label: string; tone: Tone }> = {
  PENDIENTE: { label: "Pendiente", tone: "warning" },
  SUBIDO: { label: "Subido", tone: "info" },
  RECIBIDO: { label: "Recibido", tone: "success" },
};

/** Inicio del portal: saludo, estado del equipo, próxima entrega y fechas importantes. Presentacional. */
export function HomeView({ data }: { data: HomeData }) {
  const { firstName, teamName, memberCount, deliverables, deadlineIso, isOpen, events, now } = data;
  const next = deliverables.find((item) => item.status === "PENDIENTE");
  const uploaded = deliverables.filter((item) => item.status !== "PENDIENTE").length;
  const observed = deliverables.filter((item) => item.reviewStatus === "OBSERVADO").length;
  const sentence = deadlineIso && isOpen ? deadlineSentence(deadlineIso, now) : "";

  const lead = next
    ? `Tu equipo ${teamName} tiene una entrega abierta.`
    : `Tu equipo ${teamName} ya subió todos sus entregables.`;

  const tiles: { href: string; label: string; value: string; icon: LucideIcon }[] = [
    { href: "/portal/equipo", label: "Equipo", value: `${memberCount} ${memberCount === 1 ? "integrante" : "integrantes"}`, icon: Users },
    {
      href: "/portal/entregables",
      label: "Entregables",
      value: observed > 0 ? `${observed} con observaciones` : `${uploaded} de ${deliverables.length} subidos`,
      icon: FileText,
    },
    { href: "/portal/fase-final", label: "Fase final", value: data.phaseLabel, icon: Trophy },
    { href: "/portal/bases", label: "Bases", value: data.basesLabel, icon: BookOpen },
  ];

  return (
    <div className="space-y-10">
      <section aria-labelledby="saludo" className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className={`${SURFACE} ${motion.rise} relative overflow-hidden p-6 sm:p-8`} style={{ "--i": 0 } as React.CSSProperties}>
          <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-brand-purple/30 blur-3xl" />
          <h1 id="saludo" className="relative text-4xl font-semibold tracking-tight sm:text-5xl">
            Hola, {firstName}
          </h1>
          <p className="relative mt-3 max-w-xl text-sm leading-6 text-white/70 sm:text-base">
            {lead} {sentence}
          </p>
          <ul className="relative mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {tiles.map(({ href, label, value, icon: Icon }, index) => (
              <li key={label} className={motion.rise} style={{ "--i": index + 2 } as React.CSSProperties}>
                <Link href={href} className={`${motion.lift} block h-full rounded border border-white/10 bg-black/25 p-4`}>
                  <Icon aria-hidden="true" className="size-5 text-brand-pink-3" />
                  <span className="mt-3 block text-sm font-semibold">{label}</span>
                  <span className="mt-0.5 block text-xs leading-5 text-white/60">{value}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <aside
          aria-label="Próxima entrega"
          className={`${motion.rise} ${next && isOpen ? motion.glow : ""} flex flex-col rounded border border-brand-pink/35 bg-brand-pink/10 p-6`}
          style={{ "--i": 1 } as React.CSSProperties}
        >
          {next ? (
            <>
              <p className="text-xs font-medium text-brand-pink-3">Próxima entrega</p>
              <h2 className="mt-1 text-xl font-semibold">{next.title}</h2>
              {deadlineIso && isOpen ? (
                <>
                  <div className="mt-5">
                    <DeadlineCountdown targetIso={deadlineIso} />
                  </div>
                  <p className="mt-4 text-xs leading-5 text-white/70">Cierre: {LONG.format(new Date(deadlineIso))}</p>
                </>
              ) : (
                <p className="mt-5 text-sm leading-6 text-white/70">
                  {deadlineIso ? "El plazo de entrega ya cerró." : "La directiva aún no definió la fecha de cierre."}
                </p>
              )}
              {isOpen && (
                <Link href="/portal/entregables" className={`${BUTTON.primary} mt-auto w-full`}>
                  Subir entregable
                  <Upload aria-hidden="true" />
                </Link>
              )}
            </>
          ) : (
            <>
              <span className="flex size-10 items-center justify-center rounded-full bg-(--hp-success)/15 text-(--hp-success)">
                <Check aria-hidden="true" className="size-5" />
              </span>
              <h2 className="mt-3 text-xl font-semibold">Todo entregado</h2>
              <p className="mt-2 text-sm leading-6 text-white/70">
                Tus entregables ya están con la directiva. Cuando los califique, verás la nota en cada uno.
              </p>
              <Link href="/portal/entregables" className={`${BUTTON.secondary} mt-auto w-full`}>
                Ver mis entregas
                <ArrowRight aria-hidden="true" />
              </Link>
            </>
          )}
        </aside>
      </section>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <section aria-labelledby="mis-entregables">
          <div className="flex items-end justify-between gap-3">
            <h2 id="mis-entregables" className="text-lg font-semibold">
              Tus entregables
            </h2>
            <Link href="/portal/entregables" className="text-sm text-white/65 underline-offset-4 hover:text-white hover:underline">
              Ver todos
            </Link>
          </div>
          <ul className="mt-4 space-y-2">
            {deliverables.map((item, index) => {
              const status = STATUS[item.status];
              return (
                <li key={item.key} className={motion.rise} style={{ "--i": index + 3 } as React.CSSProperties}>
                  <Link href="/portal/entregables" className={`${SURFACE} ${motion.lift} flex items-center gap-4 px-4 py-4`}>
                    <span className="flex size-10 shrink-0 items-center justify-center rounded bg-white/[0.06] text-brand-pink-3">
                      <FileText aria-hidden="true" className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{item.title}</span>
                      <span className="block text-xs text-white/55">
                        {item.reviewStatus === "OBSERVADO"
                          ? "La directiva dejó observaciones"
                          : item.reviewStatus === "VALIDO"
                            ? "Revisado y válido"
                            : item.status === "PENDIENTE"
                              ? "Aún sin archivo"
                              : "Esperando revisión"}
                      </span>
                    </span>
                    <span className={pillClass(item.reviewStatus === "OBSERVADO" ? "danger" : status.tone)}>
                      {item.reviewStatus === "OBSERVADO" ? "Observado" : status.label}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="proximos-eventos">
          <SectionTitle id="proximos-eventos" title="Próximos eventos" />
          {events.length === 0 ? (
            <p className={`${SURFACE} mt-4 px-4 py-6 text-sm leading-6 text-white/60`}>
              Todavía no hay fechas publicadas. Cuando la directiva las agregue al cronograma, aparecerán aquí.
            </p>
          ) : (
            <ol className={`${SURFACE} mt-4 divide-y divide-white/10`}>
              {events.map((event) => {
                const date = new Date(event.date);
                return (
                  <li key={event.id} className="flex items-center gap-4 px-4 py-3.5">
                    <time dateTime={event.date} className="w-10 shrink-0 text-center leading-none">
                      <span className="block text-lg font-semibold tabular-nums">{DAY.format(date)}</span>
                      <span className="mt-1 block text-[0.7rem] uppercase text-brand-pink-3">{MONTH.format(date).replace(".", "")}</span>
                    </time>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{event.title}</span>
                      <span className="block truncate text-xs text-white/55">{event.description}</span>
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
          <Link href="/cronograma" className="mt-3 inline-flex items-center gap-2 text-sm text-white/65 underline-offset-4 hover:text-white hover:underline">
            <CalendarDays aria-hidden="true" className="size-4" />
            Ver cronograma completo
          </Link>
        </section>
      </div>
    </div>
  );
}
