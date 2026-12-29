"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, Eye, EyeOff, Lock, LockOpen, TriangleAlert } from "lucide-react";
import { setStagePublicationAction, setStageStatusAction, setStageTeamsAction } from "@/lib/actions/admin/jury-stages";
import { FINALISTS, GRAND_FINALISTS } from "@/lib/admin/scoring";
import { STAGE_INFO, type StageStatus } from "@/lib/jurado/stages";
import type { StageBoard } from "@/lib/queries/jury-stages";
import { BUTTON, pillClass, SURFACE, type Tone } from "../ui";
import { AssignDialog } from "./assign-dialog";
import { Checklist } from "./checklist";
import { FormFooter } from "./form-footer";
import { Modal } from "./modal";
import { useAction } from "./use-action";

const STATUS: Record<StageStatus, { label: string; tone: Tone }> = {
  BLOQUEADA: { label: "Bloqueada", tone: "neutral" },
  ABIERTA: { label: "Abierta", tone: "info" },
  CERRADA: { label: "Cerrada", tone: "warning" },
};

function Step({ title, value, detail, action }: { title: string; value: ReactNode; detail: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col p-5">
      <p className="text-sm text-white/65">{title}</p>
      <p className="mt-1 text-3xl font-semibold tabular-nums tracking-tight">{value}</p>
      <div className="mt-1 text-sm leading-6 text-white/65">{detail}</div>
      {action && <div className="mt-auto pt-4">{action}</div>}
    </div>
  );
}

function TeamsDialog({ board, onClose }: { board: StageBoard; onClose: () => void }) {
  const { stage, candidates, teamIds } = board;
  const slots = stage === "SEMIFINAL" ? FINALISTS : GRAND_FINALISTS;
  // La primera vez se proponen los clasificados según el puntaje de la fase anterior.
  const [selected, setSelected] = useState(
    () => new Set(teamIds.length ? teamIds : candidates.filter((team) => team.qualified).map((team) => team.id)),
  );
  const { error, pending, run } = useAction();
  const tied = candidates.filter((team) => team.tied);

  return (
    <Modal
      title={stage === "SEMIFINAL" ? "Equipos de la semifinal" : "Equipos finalistas"}
      description={
        stage === "SEMIFINAL"
          ? `Las bases prevén ${slots} equipos, ordenados por el promedio de sus entregables.`
          : `Las bases prevén ${slots} equipos, ordenados por el puntaje de la semifinal. Al confirmar, cada equipo verá en su portal si pasó a la final.`
      }
      busy={pending}
      onClose={onClose}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          run(() => setStageTeamsAction({ stage, teamIds: [...selected] }), onClose);
        }}
      >
        {board.candidatesProvisional && (
          <p className="mb-4 rounded bg-brand-yellow/10 px-3 py-2.5 text-sm leading-6 text-brand-yellow">
            {stage === "SEMIFINAL" ? "Aún faltan notas de entregables" : "Faltan evaluaciones de la semifinal"}, así que el orden puede cambiar.
          </p>
        )}
        {tied.length > 0 && (
          <p className="mb-4 rounded bg-brand-yellow/10 px-3 py-2.5 text-sm leading-6 text-brand-yellow">
            Hay un empate en el último cupo entre {new Intl.ListFormat("es-PE").format(tied.map((team) => team.name))}.
            {stage === "FINAL" && " Según las bases, el jurado decide por deliberación. Deja marcados solo a los que pasan."}
          </p>
        )}
        <Checklist
          legend="Equipos"
          items={candidates.map((team) => ({ id: team.id, name: team.name, detail: team.rank ? `Puesto ${team.rank}` : "Sin puesto" }))}
          selected={selected}
          onChange={setSelected}
          empty={stage === "SEMIFINAL" ? "Todavía no hay equipos admitidos." : "Confirma primero los equipos de la semifinal."}
        />
        <FormFooter error={error} pending={pending} label={`Confirmar ${selected.size} ${selected.size === 1 ? "equipo" : "equipos"}`} />
      </form>
    </Modal>
  );
}

/** Estado de la etapa: equipos, reparto del jurado, avance y las decisiones de abrir, cerrar y publicar. */
export function StagePanel({ board }: { board: StageBoard }) {
  const { stage, status, results, judges, teamIds, blocker, publishedAt } = board;
  const label = STAGE_INFO[stage].label;
  const [dialog, setDialog] = useState<"teams" | "assign" | "open" | "close" | "publish" | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const { error, pending, run } = useAction();
  const close = () => setDialog(null);
  const done = (result: { message: string }) => {
    setNotice(result.message);
    close();
  };

  const activeJudges = judges.filter((judge) => judge.teamIds.length > 0);
  const uncovered = results.rows.filter((row) => row.judges === 0).length;
  const pendingCount = results.expected - results.submitted;
  const locked = status === "CERRADA";
  // Cerrada la semifinal, el siguiente paso es la final; publicar las notas queda para ese día.
  const pickFinalists = stage === "SEMIFINAL" && locked && board.statuses.FINAL === "BLOQUEADA";
  const canChooseTeams = !locked && (stage === "SEMIFINAL" || board.statuses.SEMIFINAL === "CERRADA");
  const percent = results.expected ? Math.round((results.submitted / results.expected) * 100) : 0;
  const summary =
    status === "ABIERTA"
      ? "El jurado puede calificar y corregir sus notas."
      : status === "CERRADA"
        ? "Las notas quedaron fijas. El jurado solo puede consultarlas."
        : (blocker ?? "Todo listo para abrirla cuando empiece el evento.");

  return (
    <section aria-labelledby="etapa" className={`${SURFACE} mt-4`}>
      <div className="flex flex-col gap-4 border-b border-white/10 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-3">
            <h2 id="etapa" className="text-xl font-semibold">
              {label}
            </h2>
            <span className={pillClass(STATUS[status].tone)}>{STATUS[status].label}</span>
          </div>
          <p className="mt-1 text-sm leading-6 text-white/65">{summary}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {locked && (
            <button type="button" onClick={() => setDialog("publish")} className={publishedAt || pickFinalists ? BUTTON.secondary : BUTTON.primary}>
              {publishedAt ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
              {publishedAt ? "Ocultar notas" : "Publicar notas"}
            </button>
          )}
          {status === "ABIERTA" ? (
            <button type="button" onClick={() => setDialog("close")} className={BUTTON.primary}>
              <Lock aria-hidden="true" />
              Cerrar etapa
            </button>
          ) : (
            <button type="button" disabled={blocker !== null} onClick={() => setDialog("open")} className={locked ? BUTTON.secondary : BUTTON.primary}>
              <LockOpen aria-hidden="true" />
              {locked ? "Reabrir" : "Abrir etapa"}
            </button>
          )}
          {pickFinalists && (
            <Link href="/admin/jurados?etapa=final" className={BUTTON.primary}>
              Pasar a la final
              <ArrowRight aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>

      <div className="grid divide-white/10 max-md:divide-y md:grid-cols-3 md:divide-x">
        <Step
          title="Equipos confirmados"
          value={teamIds.length}
          detail={stage === "SEMIFINAL" ? `Las bases prevén ${FINALISTS}` : `Las bases prevén ${GRAND_FINALISTS}`}
          action={
            canChooseTeams && (
              <button type="button" onClick={() => setDialog("teams")} className={BUTTON.secondary}>
                {teamIds.length ? "Cambiar equipos" : "Elegir equipos"}
              </button>
            )
          }
        />
        <Step
          title="Jurados con equipos"
          value={activeJudges.length}
          detail={
            uncovered > 0 && teamIds.length > 0 ? (
              <span className="flex items-start gap-1.5 text-brand-yellow">
                <TriangleAlert aria-hidden="true" className="mt-1 size-4 shrink-0" />
                {uncovered === 1 ? "1 equipo sin jurado" : `${uncovered} equipos sin jurado`}
              </span>
            ) : (
              `De ${judges.length} ${judges.length === 1 ? "registrado" : "registrados"}`
            )
          }
          action={
            !locked && (
              <button type="button" disabled={teamIds.length === 0 || judges.length === 0} onClick={() => setDialog("assign")} className={BUTTON.secondary}>
                Repartir equipos
              </button>
            )
          }
        />
        <Step
          title="Evaluaciones enviadas"
          value={
            <>
              {results.submitted}
              <span className="text-lg font-normal text-white/55"> de {results.expected}</span>
            </>
          }
          detail={
            <>
              <span aria-hidden="true" className="mb-1.5 mt-2 block h-1.5 overflow-hidden rounded-full bg-white/10">
                <span className={`block h-full rounded-full ${percent === 100 ? "bg-(--hp-success)" : "bg-brand-pink"}`} style={{ width: `${percent}%` }} />
              </span>
              {results.expected === 0
                ? "Se cuentan al repartir los equipos"
                : pendingCount === 0
                  ? "El jurado terminó de calificar"
                  : `Faltan ${pendingCount}`}
            </>
          }
        />
      </div>

      <p aria-live="polite" className={notice ? "border-t border-white/10 px-5 py-3 text-sm text-(--hp-success)" : "sr-only"}>
        {notice}
      </p>

      {dialog === "teams" && <TeamsDialog board={board} onClose={close} />}
      {dialog === "assign" && <AssignDialog board={board} initialJudgeIds={[]} onClose={close} />}
      {(dialog === "open" || dialog === "close") && (
        <Modal
          title={dialog === "close" ? `¿Cerrar la ${label.toLowerCase()}?` : `¿${locked ? "Reabrir" : "Abrir"} la ${label.toLowerCase()}?`}
          busy={pending}
          onClose={close}
        >
          <form
            onSubmit={(event) => {
              event.preventDefault();
              run(() => setStageStatusAction({ stage, status: dialog === "close" ? "CERRADA" : "ABIERTA" }), done);
            }}
          >
            <div className="space-y-3 text-sm leading-6 text-white/75">
              {dialog === "close" ? (
                <>
                  <p>El jurado ya no podrá cambiar sus notas y el puntaje final quedará fijo.</p>
                  {pendingCount > 0 && (
                    <p className="text-brand-yellow">
                      {pendingCount === 1 ? "Falta 1 evaluación" : `Faltan ${pendingCount} evaluaciones`} por enviar. Los borradores no cuentan para el
                      puntaje.
                    </p>
                  )}
                </>
              ) : (
                <>
                  <p>
                    {locked
                      ? "El jurado podrá volver a corregir sus notas y las que publicaste dejarán de verse."
                      : `${activeJudges.length === 1 ? "1 jurado verá" : `${activeJudges.length} jurados verán`} a sus equipos y podrán calificar de inmediato.`}
                  </p>
                  {uncovered > 0 && (
                    <p className="text-brand-yellow">
                      {uncovered === 1 ? "1 equipo no tiene" : `${uncovered} equipos no tienen`} jurado y se quedaría sin puntaje.
                    </p>
                  )}
                </>
              )}
            </div>
            <FormFooter error={error} pending={pending} label={dialog === "close" ? "Cerrar etapa" : locked ? "Reabrir" : "Abrir etapa"} />
          </form>
        </Modal>
      )}
      {dialog === "publish" && (
        <Modal title={publishedAt ? "¿Ocultar las notas?" : "¿Publicar las notas?"} busy={pending} onClose={close}>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              run(() => setStagePublicationAction({ stage, published: !publishedAt }), done);
            }}
          >
            <div className="space-y-3 text-sm leading-6 text-white/75">
              <p>
                {publishedAt
                  ? "Los equipos dejarán de ver su puntaje en el portal."
                  : "Cada equipo verá en su portal su puntaje final y su promedio por criterio. Los comentarios y la nota de cada jurado no se muestran."}
              </p>
              {!publishedAt && stage === "SEMIFINAL" && <p className="text-brand-yellow">Lo acordado es publicarlas recién el día de la final.</p>}
            </div>
            <FormFooter error={error} pending={pending} label={publishedAt ? "Ocultar notas" : "Publicar notas"} />
          </form>
        </Modal>
      )}
    </section>
  );
}
