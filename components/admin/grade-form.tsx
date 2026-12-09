"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import { gradeDeliverableAction } from "@/lib/actions/admin/deliverable-grade";
import { GRADE_MAX } from "@/lib/deliverables/rules";
import { BUTTON } from "./ui";

type Props = { teamId: string; teamName: string; slotKey: string; initial: number | null };

// Se muestra con punto decimal, igual que el resto de cifras del panel (es-PE).
const format = (value: number | null) => (value === null ? "" : String(value));

/** Campo para calificar un entregable de 0 a 20. Vacío quita la nota. */
export function GradeForm({ teamId, teamName, slotKey, initial }: Props) {
  const router = useRouter();
  const id = useId();
  const [saved, setSaved] = useState(format(initial));
  const [value, setValue] = useState(format(initial));
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const dirty = value.trim() !== saved;

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!dirty || pending) return;
    setFeedback(null);
    startTransition(async () => {
      try {
        const result = await gradeDeliverableAction({ teamId, key: slotKey, grade: value });
        setFeedback({ ok: result.success, message: result.message });
        if (result.success) {
          const next = format(result.data?.grade ?? null);
          setSaved(next);
          setValue(next);
          router.refresh();
        }
      } catch {
        setFeedback({ ok: false, message: "No pudimos conectar con el servicio. Inténtalo de nuevo." });
      }
    });
  }

  return (
    <form onSubmit={submit} noValidate>
      <div className="flex items-center gap-2">
        <label htmlFor={id} className="sr-only">
          Nota de {teamName}, de 0 a {GRADE_MAX}
        </label>
        <input
          id={id}
          value={value}
          onChange={(event) => {
            setValue(event.target.value);
            setFeedback(null);
          }}
          inputMode="decimal"
          autoComplete="off"
          placeholder="—"
          aria-invalid={feedback && !feedback.ok ? true : undefined}
          aria-describedby={feedback ? `${id}-feedback` : undefined}
          className="h-10 w-16 rounded border border-white/15 bg-black/30 px-2 text-center text-base font-semibold tabular-nums text-white outline-none transition-colors placeholder:text-white/45 hover:border-white/30 focus-visible:border-brand-pink focus-visible:outline-none! aria-invalid:border-destructive"
        />
        <span aria-hidden="true" className="whitespace-nowrap text-sm text-white/55">
          / {GRADE_MAX}
        </span>
        {dirty || pending ? (
          <button type="submit" disabled={pending} className={`${BUTTON.primary} px-3`}>
            {pending && <Loader2 aria-hidden="true" className="animate-spin motion-reduce:animate-none" />}
            {pending ? "Guardando..." : "Guardar nota"}
          </button>
        ) : (
          saved !== "" && (
            <span className="inline-flex items-center gap-1 text-sm text-(--hp-success)">
              <Check aria-hidden="true" className="size-4" />
              Guardada
            </span>
          )
        )}
      </div>
      {/* El resultado se anuncia siempre; a la vista solo se muestran los errores, porque el éxito ya se ve en la fila. */}
      <p id={`${id}-feedback`} role="status" className={feedback && !feedback.ok ? "mt-1.5 text-xs text-[#ff9aa0]" : "sr-only"}>
        {feedback?.message}
      </p>
    </form>
  );
}
