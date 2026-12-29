import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays, ClipboardCheck, Eye, Info, Lock, Users, type LucideIcon } from "lucide-react";
import { BUTTON, pillClass, type Tone } from "@/components/admin/ui";
import motion from "@/components/portal/portal.module.css";
import type { JuryBoard } from "@/lib/jurado/board";
import { nextPendingTeam, stageLongDate } from "@/lib/jurado/scoring";
import { STAGE_INFO, STAGES, type Stage, type StageStatus } from "@/lib/jurado/stages";
import { cn } from "@/lib/utils";
import { AssignedTeams } from "./assigned-teams";

const STATUS: Record<StageStatus, { label: string; tone: Tone }> = {
  BLOQUEADA: { label: "Bloqueada", tone: "neutral" },
  ABIERTA: { label: "Abierta", tone: "info" },
  CERRADA: { label: "Cerrada", tone: "warning" },
};

type StageBoard = JuryBoard["stages"][Stage];

function Fact({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2.5">
      <Icon aria-hidden="true" className="mt-1 size-4 shrink-0 text-white/45" />
      <span>{children}</span>
    </li>
  );
}

function StageCard({ stage, board, index }: { stage: Stage; board: StageBoard; index: number }) {
  const { slug, label, format, photo } = STAGE_INFO[stage];
  const { status, teams, date } = board;
  const sent = teams.filter((team) => team.evaluationState === "completed").length;
  const started = teams.some((team) => team.evaluationState !== "pending");
  const finished = teams.length > 0 && sent === teams.length;
  const active = status === "ABIERTA" && teams.length > 0;
  const available = status !== "BLOQUEADA" && teams.length > 0;
  // Con todo enviado se vuelve al primer equipo, para repasar las notas en orden.
  const target = nextPendingTeam(teams, "") ?? teams[0];
  const action =
    status === "CERRADA" ? "Ver mis notas" : finished ? "Revisar mis notas" : `${started ? "Continuar" : "Evaluar"} ${label.toLowerCase()}`;
  const percent = teams.length ? Math.round((sent / teams.length) * 100) : 0;

  return (
    <article
      aria-labelledby={`etapa-${slug}`}
      className={cn(
        motion.rise,
        "group relative isolate flex flex-col overflow-hidden rounded border bg-(--hp-panel)",
        active ? `${motion.lift} max-md:order-first border-brand-pink/60 hover:border-brand-pink!` : "border-white/10",
      )}
      style={{ "--i": index } as React.CSSProperties}
    >
      <div className="relative -mb-px h-44 overflow-hidden sm:h-56">
        <Image
          src={photo}
          alt=""
          fill
          priority
          sizes="(min-width: 768px) 36rem, 100vw"
          className={cn(
            "object-cover object-[50%_30%] transition-transform duration-700 ease-out motion-reduce:transition-none",
            available ? "group-hover:scale-[1.04]" : "opacity-45 grayscale",
          )}
        />
        <div aria-hidden="true" className="absolute inset-x-0 -bottom-px top-0 bg-gradient-to-t from-(--hp-panel) from-[2px] via-(--hp-panel)/25 to-transparent" />
      </div>

      <div className="relative -mt-10 flex flex-1 flex-col p-5 pt-0 sm:p-7 sm:pt-0">
        <div className="flex items-end justify-between gap-3">
          <h2 id={`etapa-${slug}`} className={cn("text-3xl font-semibold tracking-tight", !available && "text-white/80")}>
            {label}
          </h2>
          <span className="flex rounded-full bg-(--hp-panel)/90">
            <span className={pillClass(STATUS[status].tone)}>
              {status === "BLOQUEADA" && <Lock aria-hidden="true" className="size-3" />}
              {STATUS[status].label}
            </span>
          </span>
        </div>

        <ul className={cn("mt-5 space-y-2 text-sm leading-6", available ? "text-white/80" : "text-white/60")}>
          {date && <Fact icon={CalendarDays}>{stageLongDate(date)}</Fact>}
          <Fact icon={Users}>
            {available && `${teams.length} ${teams.length === 1 ? "equipo a tu cargo" : "equipos a tu cargo"}. `}
            {format}
          </Fact>
          {available ? (
            <Fact icon={ClipboardCheck}>
              <span className="tabular-nums">
                {sent} de {teams.length} evaluados
              </span>
            </Fact>
          ) : (
            <Fact icon={status === "BLOQUEADA" ? Lock : Info}>
              {status !== "BLOQUEADA"
                ? "No tienes equipos asignados en esta etapa"
                : stage === "FINAL"
                  ? "Se abre al cerrar la semifinal"
                  : "La directiva la abrirá el día del evento"}
            </Fact>
          )}
        </ul>

        <div className="mt-auto pt-6">
          {available && target ? (
            <>
              <div aria-hidden="true" className="mb-5 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className={cn("h-full rounded-full transition-[width] duration-500", finished ? "bg-(--hp-success)" : "bg-brand-pink")}
                  style={{ width: `${percent}%` }}
                />
              </div>
              {/* El enlace cubre toda la tarjeta, que se comporta como un solo botón. */}
              <Link
                href={`/jurado/${slug}/${target.id}`}
                className={cn(active && !finished ? BUTTON.primary : BUTTON.secondary, "min-h-12 w-full after:absolute after:inset-0")}
              >
                {action}
                {active && !finished ? (
                  <ArrowRight aria-hidden="true" className="transition-transform group-hover:translate-x-1 motion-reduce:transform-none" />
                ) : (
                  <Eye aria-hidden="true" />
                )}
              </Link>
            </>
          ) : (
            <p className="flex min-h-12 w-full items-center justify-center gap-2 rounded border border-dashed border-white/15 px-4 text-sm font-medium text-white/60">
              Aún no disponible
            </p>
          )}
        </div>
      </div>
    </article>
  );
}

/** Bienvenida del jurado (JUR-02): elegir la etapa y retomar los equipos asignados. Presentacional. */
export function WelcomeView({ firstName, board }: { firstName: string; board: JuryBoard }) {
  const { rubric, stages } = board;
  // La lista acompaña a la etapa en curso; si ninguna está abierta, a la última que cerró.
  const listed =
    STAGES.find((stage) => stages[stage].status === "ABIERTA" && stages[stage].teams.length > 0) ??
    STAGES.findLast((stage) => stages[stage].status === "CERRADA" && stages[stage].teams.length > 0);

  return (
    <main className="relative isolate overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[34rem] bg-[radial-gradient(48%_70%_at_12%_0%,rgb(138_40_153/0.28),transparent_72%),radial-gradient(42%_60%_at_88%_0%,rgb(41_37_99/0.6),transparent_74%)]"
      />
      <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-9 sm:px-8 sm:pt-14">
        <h1 className="max-w-3xl text-balance text-3xl font-semibold leading-[1.1] tracking-tight sm:text-5xl">
          Hola, {firstName}. ¿Qué vas a evaluar hoy?
        </h1>
        <p className="mt-4 max-w-2xl text-pretty text-sm leading-6 text-white/70 sm:text-base sm:leading-7">
          Las notas de semifinal y final se guardan por separado. Puedes editar una nota hasta que la directiva cierre la etapa.
        </p>

        <div className="mt-8 grid gap-4 sm:mt-10 md:grid-cols-2 md:gap-6">
          {STAGES.map((stage, index) => (
            <StageCard key={stage} stage={stage} board={stages[stage]} index={index} />
          ))}
        </div>

        {listed && rubric && (
          <AssignedTeams
            stage={listed}
            closed={stages[listed].status === "CERRADA"}
            criteria={rubric.criteria}
            teams={stages[listed].teams}
          />
        )}
      </div>
    </main>
  );
}
