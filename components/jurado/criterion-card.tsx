"use client";

import { useState } from "react";
import { ChevronDown, TriangleAlert } from "lucide-react";
import { FIELD } from "@/components/admin/ui";
import { scoreOptions } from "@/lib/jurado/scoring";
import type { CriterionView } from "@/lib/queries/jury";
import { cn } from "@/lib/utils";

export type CriterionAnswer = { score: number; comments: string };

type Props = {
  id: string;
  criterion: CriterionView;
  answer: CriterionAnswer | undefined;
  disabled: boolean;
  /** Etapa cerrada: la nota solo se consulta. */
  readOnly: boolean;
  /** Se intentó enviar sin calificar este criterio. */
  missing: boolean;
  onChange: (answer: CriterionAnswer) => void;
};

const MAX_COMMENT = 1000;

/** Un criterio de la rúbrica: pregunta, notas con su descripción oficial y, tras calificar, las razones. */
export function CriterionCard({ id, criterion, answer, disabled, readOnly, missing, onChange }: Props) {
  const [preview, setPreview] = useState<number | null>(null);
  const { name, description, maxScore, levels } = criterion;
  const options = scoreOptions(maxScore);
  const score = answer?.score ?? null;
  const shown = preview ?? score;
  const choose = (value: number) => onChange({ score: value, comments: answer?.comments ?? "" });

  return (
    <fieldset
      id={id}
      disabled={disabled}
      aria-describedby={missing ? `${id}-falta` : undefined}
      className={cn(
        "flex min-w-0 scroll-mt-24 flex-col rounded border bg-(--hp-panel) p-5 transition-colors sm:p-6",
        missing ? "border-brand-yellow/60" : score !== null ? "border-white/20" : "border-white/10",
      )}
    >
      <legend className="sr-only">
        {name}. {description}
      </legend>
      <div aria-hidden="true">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-semibold">{name}</h2>
          <span className={cn("text-sm tabular-nums", score === null ? "text-white/50" : "font-semibold text-brand-pink-3")}>
            {score === null ? "Sin nota" : `${score} / ${maxScore}`}
          </span>
        </div>
        {description && <p className="mt-1 text-pretty text-sm leading-6 text-white/70">{description}</p>}
      </div>

      {options ? (
        <div
          className="mt-4 grid gap-1.5 sm:gap-2"
          style={{ gridTemplateColumns: `repeat(${Math.min(options.length, 5)}, minmax(0, 1fr))` }}
          onPointerLeave={() => setPreview(null)}
        >
          {options.map(({ value, label }) => (
            <label key={value} className={cn("min-w-0", disabled ? "cursor-default" : "cursor-pointer")} onPointerEnter={(event) => event.pointerType === "mouse" && setPreview(value)}>
              <input
                type="radio"
                name={id}
                value={value}
                checked={score === value}
                onChange={() => {
                  setPreview(null);
                  choose(value);
                }}
                aria-label={label ? `${value}, ${label}` : String(value)}
                className="peer sr-only"
              />
              <span
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-1 rounded border px-0.5 py-2 text-center transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.97] motion-reduce:transition-none sm:min-h-16",
                  "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-pink-3",
                  score === value
                    ? "border-brand-pink bg-brand-pink text-brand-ink"
                    : score !== null && value < score
                      ? "border-brand-pink/35 bg-brand-pink/15 text-brand-pink-4"
                      : cn("border-white/10 bg-black/25 text-white/85", !disabled && "hover:border-white/40"),
                )}
              >
                <span className="text-xl font-semibold leading-none tabular-nums">{value}</span>
                {label && <span className="hidden max-w-full truncate text-[0.6875rem] leading-tight sm:block">{label}</span>}
              </span>
            </label>
          ))}
        </div>
      ) : (
        <label className="mt-4 block text-sm font-medium">
          Nota de 1 a {maxScore}
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={maxScore}
            step={1}
            value={score ?? ""}
            onChange={(event) => {
              const value = event.target.valueAsNumber;
              if (Number.isInteger(value) && value >= 1 && value <= maxScore) choose(value);
            }}
            className={cn(FIELD, "mt-1.5 max-w-32")}
          />
        </label>
      )}

      {/* Descripción de la nota según las bases; en pantallas con cursor se adelanta al pasar por cada botón. */}
      <div className="mt-3 min-h-10 text-sm leading-5">
        {shown !== null && levels[shown - 1] ? (
          <p className="text-white/80">
            {options?.[shown - 1]?.label && <span className="font-semibold text-white sm:hidden">{options[shown - 1].label}. </span>}
            {levels[shown - 1]}
          </p>
        ) : shown !== null && options?.[shown - 1]?.label ? (
          <p className="text-white/80 sm:hidden">{options[shown - 1].label}</p>
        ) : missing ? (
          <p id={`${id}-falta`} className="flex items-center gap-2 text-brand-yellow">
            <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
            Falta calificar este criterio
          </p>
        ) : null}
        {score === null && levels.length > 0 && preview === null && (
          <details className="group/guia">
            <summary className="flex min-h-8 w-fit cursor-pointer list-none items-center gap-1.5 text-white/65 transition-colors hover:text-white [&::-webkit-details-marker]:hidden">
              Qué significa cada nota
              <ChevronDown aria-hidden="true" className="size-4 transition-transform group-open/guia:rotate-180 motion-reduce:transition-none" />
            </summary>
            <ol className="mt-2 space-y-1.5 text-white/70">
              {levels.map((text, index) => (
                <li key={index} className="flex gap-2.5">
                  <span className="w-3 shrink-0 font-semibold tabular-nums text-brand-pink-3">{index + 1}</span>
                  {text}
                </li>
              ))}
            </ol>
          </details>
        )}
      </div>

      {answer && (!readOnly || answer.comments) && (
        <label className="mt-3 block">
          <span className="sr-only">Razones de la nota de {name} (opcional)</span>
          <textarea
            rows={2}
            maxLength={MAX_COMMENT}
            value={answer.comments}
            onChange={(event) => onChange({ ...answer, comments: event.target.value })}
            placeholder="Anota tus razones (opcional)"
            className="field-sizing-content max-h-48 min-h-16 w-full resize-none rounded border border-white/15 bg-black/25 px-3 py-2.5 text-base leading-6 text-white outline-none transition-colors placeholder:text-white/50 hover:border-white/30 focus-visible:border-brand-pink focus-visible:outline-none! disabled:opacity-70 sm:text-sm"
          />
        </label>
      )}
    </fieldset>
  );
}
