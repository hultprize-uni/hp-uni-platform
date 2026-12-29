"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, CheckCircle2, CircleAlert, FileText, Home, Loader2, Lock, Save } from "lucide-react";
import { Avatar } from "@/components/admin/avatar";
import { BUTTON, pillClass, SURFACE } from "@/components/admin/ui";
import motion from "@/components/portal/portal.module.css";
import { saveEvaluationAction } from "@/lib/actions/jurado/evaluations";
import { createDraftSaver, type SaveStatus } from "@/lib/jurado/draft-saver";
import { nextPendingTeam, partialAverage } from "@/lib/jurado/scoring";
import { formatScore, scoreScale, STAGE_INFO, type Stage } from "@/lib/jurado/stages";
import type { AssignedTeamSummary, EvaluationView, RubricView } from "@/lib/queries/jury";
import { cn } from "@/lib/utils";
import { CriterionCard, type CriterionAnswer } from "./criterion-card";
import { TeamSwitcher } from "./team-switcher";

export type TeamMaterial = { key: string; title: string; available: boolean };

type Answers = Record<string, CriterionAnswer>;

type Props = {
  stage: Stage;
  /** Con la etapa cerrada las notas quedan en solo lectura. */
  open: boolean;
  rubric: RubricView;
  team: { id: string; name: string; project: string | null; memberCount: number };
  evaluation: EvaluationView | null;
  materials: TeamMaterial[];
  teams: AssignedTeamSummary[];
  /** Equipo cuya evaluación se acaba de enviar. */
  sentTeam: string | null;
  fileError: boolean;
};

const CONNECTION_ERROR = "No pudimos conectar con el servicio. Revisa tu conexión e inténtalo de nuevo.";

const cardId = (criterionId: string) => `criterio-${criterionId}`;

/** Calificación de un equipo (JUR-03): criterios de la rúbrica, guardado automático y paso al siguiente equipo. */
export function TeamEvaluationWorkspace({ stage, open, rubric, team, evaluation, materials, teams, sentTeam, fileError }: Props) {
  const router = useRouter();
  const { slug, label } = STAGE_INFO[stage];
  const [answers, setAnswers] = useState<Answers>(() =>
    Object.fromEntries((evaluation?.scores ?? []).map((item) => [item.criterionId, { score: item.score, comments: item.comments ?? "" }])),
  );
  const [save, setSave] = useState<{ status: SaveStatus; message?: string }>({ status: "idle" });
  const [submitting, setSubmitting] = useState(false);
  const [showMissing, setShowMissing] = useState(false);
  const [error, setError] = useState("");
  const submitted = evaluation?.isCompleted ?? false;

  const payload = (values: Answers, finalize: boolean) => ({
    stage,
    teamId: team.id,
    rubricId: rubric.id,
    feedback: evaluation?.feedback ?? undefined,
    finalize,
    scores: rubric.criteria.flatMap(({ id }) =>
      values[id] ? [{ criterionId: id, score: values[id].score, comments: values[id].comments.trim() || undefined }] : [],
    ),
  });

  const [saver] = useState(() =>
    createDraftSaver<Answers>({
      send: async (values) => {
        const result = await saveEvaluationAction(payload(values, false));
        return result.success ? null : result.message;
      },
      onStatus: (status, message) => setSave({ status, message }),
    }),
  );

  // Lo pendiente se envía al cambiar de equipo; al cerrar la pestaña el navegador pide confirmación.
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (saver.hasUnsaved()) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("beforeunload", warn);
      if (saver.hasUnsaved()) void saver.flush();
    };
  }, [saver]);

  const average = partialAverage(
    rubric.criteria,
    Object.fromEntries(Object.entries(answers).map(([id, answer]) => [id, answer.score])),
  );
  const missing = rubric.criteria.filter((criterion) => !answers[criterion.id]);
  const nextTeam = nextPendingTeam(teams, team.id);
  const max = scoreScale(rubric.criteria);

  function change(criterionId: string, answer: CriterionAnswer) {
    const next = { ...answers, [criterionId]: answer };
    setAnswers(next);
    setError("");
    saver.queue(next);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    if (missing.length > 0) {
      setShowMissing(true);
      const card = document.getElementById(cardId(missing[0].id));
      card?.scrollIntoView({ block: "center" });
      card?.querySelector("input")?.focus({ preventScroll: true });
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      // El borrador en curso termina antes, para que no se escriba después de la nota enviada.
      await saver.flush();
      const result = await saveEvaluationAction(payload(answers, true));
      if (result.success) {
        router.push(nextTeam ? `/jurado/${slug}/${nextTeam.id}?enviado=${encodeURIComponent(team.id)}` : "/jurado");
        return;
      }
      setError(result.message);
    } catch {
      setError(CONNECTION_ERROR);
    }
    setSubmitting(false);
  }

  const problem = error || (save.status === "error" ? (save.message ?? CONNECTION_ERROR) : "");
  const deck = materials[0];

  return (
    <div className="mx-auto grid w-full max-w-[1440px] gap-5 px-4 pt-5 sm:px-8 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-8 lg:pt-8">
      <TeamSwitcher slug={slug} teams={teams} currentId={team.id} />

      <main className={`min-w-0 ${motion.rise}`}>
        {sentTeam && open && (
          <p role="status" className="mb-5 flex items-center gap-2.5 rounded border border-(--hp-success)/30 bg-(--hp-success)/10 px-4 py-3 text-sm text-(--hp-success)">
            <CheckCircle2 aria-hidden="true" className="size-4 shrink-0" />
            Enviaste la evaluación de {sentTeam}. Sigue con {team.name}.
          </p>
        )}
        {!open && (
          <p role="status" className="mb-5 flex items-center gap-2.5 rounded bg-brand-yellow/10 px-4 py-3 text-sm text-brand-yellow">
            <Lock aria-hidden="true" className="size-4 shrink-0" />
            La directiva cerró la {label.toLowerCase()}. Puedes consultar tus notas, pero ya no cambiarlas.
          </p>
        )}
        {fileError && (
          <p role="alert" className="mb-5 flex items-center gap-2.5 rounded bg-(--hp-danger)/10 px-4 py-3 text-sm text-[#ff9aa0]">
            <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
            No pudimos abrir ese archivo. Inténtalo de nuevo o avisa a la directiva.
          </p>
        )}

        <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
          <div className="flex min-w-0 items-start gap-4">
            <Avatar name={team.name} className="size-14 rounded! text-lg sm:size-16" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <h1 className="text-balance text-2xl font-semibold leading-tight tracking-tight [overflow-wrap:anywhere] sm:text-3xl">{team.name}</h1>
                {submitted && (
                  <span className={pillClass("success")}>
                    <Check aria-hidden="true" className="size-3" />
                    Enviada
                  </span>
                )}
              </div>
              <p className="mt-1.5 max-w-2xl text-pretty text-sm leading-6 text-white/70">
                {team.project ?? `Equipo de ${team.memberCount} integrantes.`}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-x-2 gap-y-1 sm:flex-col sm:items-end">
            {deck.available ? (
              <a href={`/jurado/${slug}/${team.id}/entregables/${deck.key}`} target="_blank" rel="noopener" className={BUTTON.secondary}>
                <FileText aria-hidden="true" />
                Ver pitch deck
              </a>
            ) : (
              <span className="text-sm text-white/55">Sin pitch deck</span>
            )}
            <div className="flex sm:-mr-2">
              {materials.slice(1).map(
                (material) =>
                  material.available && (
                    <a
                      key={material.key}
                      href={`/jurado/${slug}/${team.id}/entregables/${material.key}`}
                      target="_blank"
                      rel="noopener"
                      className="inline-flex min-h-10 items-center px-2 text-sm text-white/65 underline decoration-white/25 underline-offset-4 transition-colors hover:text-white"
                    >
                      {material.title}
                    </a>
                  ),
              )}
            </div>
          </div>
        </header>

        <form onSubmit={submit} noValidate>
          <div className="mt-6 grid gap-4 xl:grid-cols-2">
            {rubric.criteria.map((criterion) => (
              <CriterionCard
                key={criterion.id}
                id={cardId(criterion.id)}
                criterion={criterion}
                answer={answers[criterion.id]}
                disabled={!open || submitting}
                readOnly={!open}
                missing={showMissing && !answers[criterion.id]}
                onChange={(answer) => change(criterion.id, answer)}
              />
            ))}
          </div>

          <footer
            className={cn(
              SURFACE,
              "sticky bottom-0 z-30 -mx-4 mt-6 rounded-none border-x-0 border-b-0 bg-(--hp-raised)/95 px-4 pt-3 backdrop-blur [padding-bottom:max(0.75rem,env(safe-area-inset-bottom))] sm:-mx-8 sm:px-8",
              "lg:bottom-4 lg:mx-0 lg:mb-8 lg:rounded lg:border lg:px-6 lg:py-4 lg:shadow-[0_18px_50px_-12px_rgb(0_0_0/0.7)]",
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
              <div className="flex min-w-0 flex-1 items-center gap-4 sm:flex-none">
                <div>
                  <p className="text-xs text-white/60">{missing.length === 0 ? "Tu puntaje" : "Promedio parcial"}</p>
                  <p className="whitespace-nowrap text-2xl font-semibold leading-tight tabular-nums">
                    {formatScore(average?.value ?? null)}
                    <span className="text-sm font-normal text-white/55"> / {max}</span>
                  </p>
                </div>
                <div aria-live="polite" className="min-w-0 text-xs leading-5">
                  {missing.length > 0 && (
                    <p className={showMissing ? "text-brand-yellow" : "text-white/65"}>
                      Falta{missing.length === 1 ? "" : "n"} {missing.length} {missing.length === 1 ? "criterio" : "criterios"}
                    </p>
                  )}
                  {open && !problem && save.status !== "idle" && (
                    <p className={cn("flex items-center gap-1.5", save.status === "saved" ? "text-(--hp-success)" : "text-white/65")}>
                      {save.status === "saved" ? (
                        <Check aria-hidden="true" className="size-3.5" />
                      ) : (
                        <Loader2 aria-hidden="true" className="size-3.5 animate-spin motion-reduce:animate-none" />
                      )}
                      {save.status !== "saved" ? "Guardando..." : submitted ? "Cambios guardados" : "Borrador guardado"}
                    </p>
                  )}
                  {submitted && open && save.status === "idle" && <p className="text-white/65">Puedes corregirla mientras la etapa siga abierta</p>}
                </div>
              </div>

              <div className="flex w-full items-center gap-2 sm:w-auto">
                {open && !submitted ? (
                  <>
                    <button
                      type="button"
                      onClick={() => void saver.flush()}
                      disabled={submitting || (save.status !== "saving" && save.status !== "error")}
                      aria-label="Guardar borrador"
                      className={`${BUTTON.secondary} min-h-12 max-sm:px-3.5`}
                    >
                      <Save aria-hidden="true" />
                      <span className="max-sm:hidden">Guardar borrador</span>
                    </button>
                    <button type="submit" disabled={submitting} aria-busy={submitting} className={`${BUTTON.primary} min-h-12 flex-1 sm:flex-none`}>
                      {submitting ? "Enviando..." : nextTeam ? "Enviar y pasar al siguiente" : "Enviar evaluación"}
                      {submitting ? <Loader2 aria-hidden="true" className="animate-spin motion-reduce:animate-none" /> : <ArrowRight aria-hidden="true" />}
                    </button>
                  </>
                ) : open && nextTeam ? (
                  <Link href={`/jurado/${slug}/${nextTeam.id}`} className={`${BUTTON.primary} min-h-12 flex-1 sm:flex-none`}>
                    Siguiente pendiente
                    <ArrowRight aria-hidden="true" />
                  </Link>
                ) : (
                  <Link href="/jurado" className={`${BUTTON.secondary} min-h-12 flex-1 sm:flex-none`}>
                    <Home aria-hidden="true" />
                    Volver al inicio
                  </Link>
                )}
              </div>
            </div>
            {problem && (
              <p role="alert" className="mt-3 flex items-start gap-2 text-sm leading-5 text-[#ff9aa0]">
                <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                {problem}
              </p>
            )}
          </footer>
        </form>
      </main>
    </div>
  );
}
