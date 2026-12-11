"use client";

import { Controller, useWatch, type Control, type ControllerRenderProps } from "react-hook-form";
import { AVAILABILITY, INTERESTS, MAX_INTERESTS, SKILLS } from "@/lib/matchmaking/profile";
import type { TeamRegistrationFormValues } from "@/lib/validations/team-schema";

type Props = { control: Control<TeamRegistrationFormValues> };

/** Bloque de la inscripción individual: pedir equipo y responder tres preguntas sin escribir nada. */
export function MatchProfileFields({ control }: Props) {
  const lookingForTeam = useWatch({ control, name: "matchProfile.lookingForTeam" });

  return (
    <div className="flex flex-col gap-5 border-t border-border pt-5">
      <Controller
        control={control}
        name="matchProfile.lookingForTeam"
        render={({ field }) => (
          <label className="flex min-h-11 cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              ref={field.ref}
              checked={field.value ?? false}
              onChange={(event) => field.onChange(event.target.checked)}
              onBlur={field.onBlur}
              className="mt-0.5 size-5 shrink-0 cursor-pointer accent-brand-pink"
            />
            <span className="flex flex-col gap-1">
              <span className="font-semibold">Ayúdenme a encontrar equipo</span>
              <span className="text-sm text-muted-foreground">
                {field.value
                  ? "Responde con tres toques. Solo las verán la organización y quienes te propongamos como equipo."
                  : "Participarás por tu cuenta."}
              </span>
            </span>
          </label>
        )}
      />

      {lookingForTeam && (
        <>
          <Controller
            control={control}
            name="matchProfile.skill"
            render={({ field, fieldState }) => (
              <ChipGroup
                legend="¿Qué se te da mejor?"
                hint="Elige una"
                name="matchProfile.skill"
                options={SKILLS}
                selected={field.value ? [field.value] : []}
                onToggle={(value) => field.onChange(value)}
                type="radio"
                inputRef={field.ref}
                error={fieldState.error?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="matchProfile.interests"
            render={({ field, fieldState }) => (
              <ChipGroup
                legend="¿Qué tema te mueve?"
                hint={`Hasta ${MAX_INTERESTS}`}
                name="matchProfile.interests"
                options={INTERESTS}
                selected={field.value ?? []}
                onToggle={(value) => toggle(field, value)}
                max={MAX_INTERESTS}
                type="checkbox"
                inputRef={field.ref}
                error={fieldState.error?.message}
              />
            )}
          />
          <Controller
            control={control}
            name="matchProfile.availability"
            render={({ field, fieldState }) => (
              <ChipGroup
                legend="¿Cuándo puedes reunirte?"
                hint="Todas las que quieras"
                name="matchProfile.availability"
                options={AVAILABILITY}
                selected={field.value ?? []}
                onToggle={(value) => toggle(field, value)}
                type="checkbox"
                inputRef={field.ref}
                error={fieldState.error?.message}
              />
            )}
          />
        </>
      )}
    </div>
  );
}

function toggle(
  field:
    | ControllerRenderProps<TeamRegistrationFormValues, "matchProfile.interests">
    | ControllerRenderProps<TeamRegistrationFormValues, "matchProfile.availability">,
  value: string,
) {
  const current: string[] = field.value ?? [];
  field.onChange(current.includes(value) ? current.filter((item) => item !== value) : [...current, value]);
}

type ChipGroupProps = {
  legend: string;
  hint: string;
  name: string;
  options: Record<string, string>;
  selected: string[];
  onToggle: (value: string) => void;
  type: "radio" | "checkbox";
  max?: number;
  inputRef: (element: HTMLInputElement | null) => void;
  error?: string;
};

/** Opciones como fichas: por debajo son radios o casillas nativas, con su teclado y su lectura en voz alta. */
function ChipGroup({ legend, hint, name, options, selected, onToggle, type, max, inputRef, error }: ChipGroupProps) {
  const errorId = `${name}-error`;
  const full = max !== undefined && selected.length >= max;
  return (
    <fieldset aria-describedby={error ? errorId : undefined} className="min-w-0">
      <legend className="mb-2.5 text-sm font-semibold">
        {legend} <span className="font-normal text-muted-foreground">· {hint}</span>
      </legend>
      <div className="flex flex-wrap gap-2">
        {Object.entries(options).map(([value, label], index) => {
          const checked = selected.includes(value);
          return (
            <label
              key={value}
              className="inline-flex min-h-11 cursor-pointer select-none items-center rounded-full border border-white/20 px-4 text-sm transition-[background-color,border-color,color,transform] duration-150 hover:border-white/45 active:scale-[0.97] has-checked:border-brand-pink has-checked:bg-brand-pink has-checked:font-semibold has-checked:text-brand-ink has-disabled:pointer-events-none has-disabled:opacity-40 has-focus-visible:outline has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-pink-3"
            >
              <input
                ref={index === 0 ? inputRef : undefined}
                type={type}
                name={name}
                value={value}
                checked={checked}
                disabled={full && !checked}
                onChange={() => onToggle(value)}
                className="sr-only"
              />
              {label}
            </label>
          );
        })}
      </div>
      {error && (
        <p id={errorId} role="alert" className="mt-2 text-sm text-destructive">
          {error}
        </p>
      )}
    </fieldset>
  );
}
