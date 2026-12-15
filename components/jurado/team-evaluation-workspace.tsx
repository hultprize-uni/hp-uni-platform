"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { ArrowRight, Check, CheckCircle2, ChevronRight, CircleAlert, LoaderCircle, Save, Video } from "lucide-react";
import { Avatar } from "@/components/admin/avatar";
import { BUTTON, pillClass } from "@/components/admin/ui";
import type { AssignedTeam, CriterionAnswer, EvaluationDraft, EvaluationSubmission } from "@/lib/jurado/mock-data";
import { evaluationRubric, MAX_SCORE, SCORE_SCALE } from "@/lib/jurado/mock-data";
import { cn } from "@/lib/utils";

type SaveStatus = "loading" | "saving" | "saved" | "error";

const saveStatusContent: Record<SaveStatus, { label: string; icon: typeof Check; className: string }> = {
  loading: { label: "Cargando borrador", icon: LoaderCircle, className: "text-white/45" },
  saving: { label: "Guardando...", icon: LoaderCircle, className: "text-brand-pink-3" },
  saved: { label: "Borrador guardado en este dispositivo", icon: CheckCircle2, className: "text-(--hp-success)" },
  error: { label: "No se pudo guardar el borrador", icon: CircleAlert, className: "text-[#ff9aa0]" },
};

// La versión del almacenamiento cambia cuando cambia la escala, para no leer notas guardadas con otra rúbrica.
const STORAGE_PREFIX = "jury-evaluation:v2:";

function readDraftAnswers(value: unknown, teamId: string): CriterionAnswer[] | null {
  if (!value || typeof value !== "object") return null;

  const draft = value as Partial<EvaluationDraft>;
  if (draft.teamId !== teamId || !Array.isArray(draft.answers)) return null;

  const savedAnswers = new Map(
    draft.answers
      .filter((answer): answer is CriterionAnswer => Boolean(answer) && typeof answer.criterionId === "string")
      .map((answer) => [answer.criterionId, answer]),
  );

  return evaluationRubric.map((criterion) => {
    const saved = savedAnswers.get(criterion.id);
    const score = saved?.score;

    return {
      criterionId: criterion.id,
      weight: criterion.weight,
      score: typeof score === "number" && Number.isInteger(score) && score >= 1 && score <= MAX_SCORE ? score : null,
      feedback: typeof saved?.feedback === "string" ? saved.feedback.slice(0, 1000) : "",
    };
  });
}

function emptyAnswers(): CriterionAnswer[] {
  return evaluationRubric.map((criterion) => ({
    criterionId: criterion.id,
    weight: criterion.weight,
    score: null,
    feedback: "",
  }));
}

function loadStoredEvaluation(storageKey: string, teamId: string) {
  try {
    const rawDraft = window.localStorage.getItem(storageKey);
    const restored = rawDraft ? readDraftAnswers(JSON.parse(rawDraft), teamId) : null;
    return {
      answers: restored ?? emptyAnswers(),
      submitted: window.localStorage.getItem(`${storageKey}:submitted`) === "true",
      status: "saved" as SaveStatus,
    };
  } catch {
    return { answers: emptyAnswers(), submitted: false, status: "error" as SaveStatus };
  }
}

const subscribeNever = () => () => {};

const STATUS_PILL = { pending: "neutral", "in-progress": "brand", completed: "success" } as const;
const SCORE_FORMAT = new Intl.NumberFormat("es-PE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

type Props = {
  team: AssignedTeam;
  /** Todos los equipos asignados, para la lista lateral. */
  teams: AssignedTeam[];
  /** Equipo que sigue al actual; null si es el último. */
  nextTeamId: string | null;
};

export function TeamEvaluationWorkspace(props: Props) {
  // El borrador local solo existe en el navegador: se monta de nuevo tras la hidratación.
  const isClient = useSyncExternalStore(subscribeNever, () => true, () => false);

  return <EvaluationWorkspace key={isClient ? "client" : "server"} {...props} isClient={isClient} />;
}

function EvaluationWorkspace({ team, teams, nextTeamId, isClient }: Props & { isClient: boolean }) {
  const router = useRouter();
  const storageKey = `${STORAGE_PREFIX}${team.id}`;
  const [initial] = useState(() =>
    isClient
      ? loadStoredEvaluation(storageKey, team.id)
      : { answers: emptyAnswers(), submitted: false, status: "loading" as SaveStatus },
  );
  const [answers, setAnswers] = useState<CriterionAnswer[]>(initial.answers);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>(initial.status);
  const [submitted, setSubmitted] = useState(initial.submitted);
  const [submitError, setSubmitError] = useState("");

  function persistDraft() {
    const draft: EvaluationDraft = { teamId: team.id, answers, updatedAt: new Date().toISOString() };
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(draft));
      setSaveStatus("saved");
    } catch {
      setSaveStatus("error");
    }
  }

  useEffect(() => {
    if (!isClient || submitted) return;

    const timeoutId = window.setTimeout(() => {
      const draft: EvaluationDraft = { teamId: team.id, answers, updatedAt: new Date().toISOString() };
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(draft));
        setSaveStatus("saved");
      } catch {
        setSaveStatus("error");
      }
    }, 550);

    return () => window.clearTimeout(timeoutId);
  }, [answers, isClient, storageKey, submitted, team.id]);

  const answeredCount = answers.filter((answer) => answer.score !== null).length;
  const missing = evaluationRubric.length - answeredCount;
  const allAnswered = missing === 0;
  // Promedio ponderado de los criterios ya puntuados, para ver el avance antes de terminar.
  const scored = answers.filter((answer) => answer.score !== null);
  const scoredWeight = scored.reduce((total, answer) => total + answer.weight, 0);
  const partialScore =
    scoredWeight > 0 ? scored.reduce((total, answer) => total + (answer.score ?? 0) * answer.weight, 0) / scoredWeight : null;
  const currentSaveStatus = saveStatusContent[saveStatus];
  const SaveStatusIcon = currentSaveStatus.icon;
  const evaluatedCount = teams.filter((item) => item.evaluationStatus === "completed" || (item.id === team.id && submitted)).length;

  function updateAnswer(criterionId: string, changes: Partial<Pick<CriterionAnswer, "score" | "feedback">>) {
    setSaveStatus("saving");
    setAnswers((current) =>
      current.map((answer) => (answer.criterionId === criterionId ? { ...answer, ...changes } : answer)),
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!allAnswered || saveStatus === "saving" || submitted) return;

    try {
      const submittedAt = new Date().toISOString();
      const submission: EvaluationSubmission = { teamId: team.id, answers, updatedAt: submittedAt, submittedAt };
      window.localStorage.setItem(`${storageKey}:final`, JSON.stringify(submission));
      window.localStorage.setItem(`${storageKey}:submitted`, "true");
      setSubmitted(true);
      setSubmitError("");
      if (nextTeamId) router.push(`/jurado/equipos/${nextTeamId}`);
    } catch {
      setSubmitError("No se pudo confirmar el envío. Revisa el almacenamiento del navegador e intenta nuevamente.");
    }
  }

  return (
    <div className="mx-auto grid w-full max-w-[1440px] gap-6 px-4 pb-32 pt-6 sm:px-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-8 lg:pt-8">
      <aside aria-label="Equipos asignados" className="lg:sticky lg:top-24 lg:self-start">
        <div className="mb-2 flex items-center justify-between px-1 text-xs text-white/55">
          <span>Equipos</span>
          <span className="tabular-nums">
            <span className="font-semibold text-brand-pink-3">{evaluatedCount}</span> / {teams.length}
          </span>
        </div>
        <ol className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-8 sm:px-8 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0">
          {teams.map((item, index) => {
            const current = item.id === team.id;
            const done = item.evaluationStatus === "completed" || (current && submitted);
            return (
              <li key={item.id} className="shrink-0 lg:shrink">
                <Link
                  href={`/jurado/equipos/${item.id}`}
                  aria-current={current ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 items-center gap-2.5 rounded px-3 text-sm transition-colors",
                    current ? "bg-brand-pink/15 text-white" : "text-white/70 hover:bg-white/5 hover:text-white",
                  )}
                >
                  <span className="w-5 text-xs tabular-nums text-white/45">{String(index + 1).padStart(2, "0")}</span>
                  <span className="min-w-0 flex-1 truncate font-medium">{item.name}</span>
                  {done ? (
                    <Check aria-label="Evaluado" className="size-4 text-(--hp-success)" />
                  ) : current ? (
                    <ChevronRight aria-hidden="true" className="hidden size-4 text-brand-pink-3 lg:block" />
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ol>
      </aside>

      <form onSubmit={handleSubmit} className="min-w-0">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 items-center gap-4">
            <Avatar name={team.name} className="size-14 text-base" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{team.name}</h1>
                <span className={pillClass(STATUS_PILL[submitted ? "completed" : team.evaluationStatus])}>
                  {submitted ? "Completado" : team.evaluationStatus === "in-progress" ? "En progreso" : team.evaluationStatus === "completed" ? "Completado" : "Pendiente"}
                </span>
              </div>
              <p className="mt-1 max-w-2xl text-sm leading-6 text-white/65">
                {team.project} <span className="text-white/40">· {team.category}</span>
              </p>
            </div>
          </div>
          <span
            className={cn(
              BUTTON.secondary,
              "pointer-events-none opacity-70",
              team.pitchStatus === "missing" && "opacity-40",
            )}
            title="El pitch deck se conectará con las entregas del equipo"
          >
            <Video aria-hidden="true" />
            {team.pitchStatus === "received" ? "Ver pitch deck" : "Pitch pendiente"}
          </span>
        </header>

        <div className="mt-6 grid gap-4 xl:grid-cols-2">
          {evaluationRubric.map((criterion, index) => {
            const answer = answers.find((item) => item.criterionId === criterion.id);
            const feedbackId = `${team.id}-${criterion.id}-feedback`;
            const score = answer?.score ?? null;

            return (
              <fieldset
                key={criterion.id}
                disabled={submitted || !isClient}
                className="min-w-0 rounded border border-white/10 bg-(--hp-panel) p-5 disabled:opacity-80"
              >
                <legend className="sr-only">{criterion.category}</legend>
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="text-base font-semibold">{criterion.category}</h2>
                  <span className={cn("text-xs tabular-nums", score === null ? "text-white/45" : "text-brand-pink-3")}>
                    {score === null ? "Sin nota" : `${score} / ${MAX_SCORE}`}
                  </span>
                </div>
                <p className="mt-1.5 text-sm leading-6 text-white/65">{criterion.question}</p>

                <div role="radiogroup" aria-label={`Nota de ${criterion.category}`} className="mt-4 grid grid-cols-5 gap-1.5 sm:gap-2">
                  {SCORE_SCALE.map(({ value, label }) => (
                    <label key={value} className="min-w-0 cursor-pointer">
                      <input
                        type="radio"
                        name={`${team.id}-${criterion.id}`}
                        value={value}
                        checked={score === value}
                        onChange={() => updateAnswer(criterion.id, { score: value })}
                        className="peer sr-only"
                      />
                      <span className="flex min-h-14 flex-col items-center justify-center gap-0.5 rounded border border-white/10 bg-black/25 px-0.5 py-2 text-center transition-[background-color,border-color,color,transform] duration-150 hover:border-white/30 active:scale-[0.97] peer-checked:border-brand-pink peer-checked:bg-brand-pink peer-checked:text-brand-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-pink-3 peer-disabled:cursor-not-allowed motion-reduce:transition-none">
                        <span className="text-lg font-semibold tabular-nums leading-none">{value}</span>
                        <span className="hidden max-w-full truncate text-[0.62rem] leading-tight opacity-75 sm:block">{label}</span>
                      </span>
                    </label>
                  ))}
                </div>
                <p aria-live="polite" className="mt-2 h-4 text-xs text-white/50 sm:hidden">
                  {score !== null ? SCORE_SCALE[score - 1].label : ""}
                </p>

                <label htmlFor={feedbackId} className="sr-only">
                  Nota de {criterion.category}
                </label>
                <textarea
                  id={feedbackId}
                  maxLength={1000}
                  rows={2}
                  value={answer?.feedback ?? ""}
                  onChange={(event) => updateAnswer(criterion.id, { feedback: event.target.value })}
                  placeholder={index === 0 ? "Anota tus razones: experiencia previa, vacíos, riesgos..." : "Anota tus razones..."}
                  className="mt-3 min-h-16 w-full resize-y rounded border border-white/10 bg-black/25 px-3 py-2.5 text-sm leading-5 text-white outline-none transition-colors placeholder:text-white/35 hover:border-white/25 focus:border-brand-pink disabled:cursor-not-allowed"
                />
              </fieldset>
            );
          })}
        </div>

        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-(--hp-sidebar)/95 backdrop-blur supports-[backdrop-filter]:bg-(--hp-sidebar)/85">
          <div className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 sm:px-8 lg:pl-[calc(2rem+15rem+2rem)]">
            <div className="min-w-0">
              <p className="text-xs text-white/55">Promedio parcial</p>
              <p className="text-lg font-semibold tabular-nums">
                {partialScore === null ? "--" : SCORE_FORMAT.format(partialScore)}
                <span className="text-sm font-normal text-white/55"> / {MAX_SCORE}</span>
                {missing > 0 && !submitted && (
                  <span className="ml-2 text-xs font-normal text-white/55">
                    · falta{missing === 1 ? "" : "n"} {missing} {missing === 1 ? "criterio" : "criterios"}
                  </span>
                )}
              </p>
              <p
                aria-live="polite"
                role={submitError ? "alert" : "status"}
                className={cn("mt-0.5 flex items-center gap-1.5 text-xs", submitError ? "text-[#ff9aa0]" : currentSaveStatus.className)}
              >
                <SaveStatusIcon
                  aria-hidden="true"
                  className={cn("size-3.5", (saveStatus === "saving" || saveStatus === "loading") && "animate-spin motion-reduce:animate-none")}
                />
                {submitError || currentSaveStatus.label}
              </p>
            </div>

            <div className="flex w-full items-center gap-2 sm:w-auto">
              <button
                type="button"
                onClick={persistDraft}
                disabled={!isClient || submitted}
                className={`${BUTTON.secondary} flex-1 sm:flex-none`}
              >
                <Save aria-hidden="true" />
                Guardar borrador
              </button>
              {submitted ? (
                nextTeamId ? (
                  <Link href={`/jurado/equipos/${nextTeamId}`} className={`${BUTTON.primary} flex-1 sm:flex-none`}>
                    Siguiente equipo
                    <ArrowRight aria-hidden="true" />
                  </Link>
                ) : (
                  <Link href="/jurado" className={`${BUTTON.primary} flex-1 sm:flex-none`}>
                    Volver al inicio
                    <Check aria-hidden="true" />
                  </Link>
                )
              ) : (
                <button
                  type="submit"
                  disabled={!isClient || !allAnswered || saveStatus === "saving"}
                  className={`${BUTTON.primary} flex-1 sm:flex-none`}
                >
                  {nextTeamId ? "Enviar y pasar al siguiente" : "Enviar evaluación"}
                  <ArrowRight aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
