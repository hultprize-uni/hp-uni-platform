"use client";

import { useId, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { gradeDeliverableAction } from "@/lib/actions/admin/deliverable-grade";
import { GRADE_MAX } from "@/lib/deliverables/rules";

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
          placeholder="0 – 20"
          aria-invalid={feedback && !feedback.ok ? true : undefined}
          aria-describedby={feedback ? `${id}-feedback` : undefined}
          className="h-10 w-20 border border-white/15 bg-white/[0.04] px-3 text-base tabular-nums text-white outline-none transition-colors placeholder:text-white/35 hover:border-white/25 focus-visible:border-brand-pink focus-visible:bg-white/[0.07] focus-visible:outline-none! aria-invalid:border-destructive"
        />
        <span aria-hidden="true" className="text-sm text-white/45">
          / {GRADE_MAX}
        </span>
        <Button
          type="submit"
          disabled={!dirty || pending}
          className="min-h-10 rounded-none bg-brand-pink px-3 text-sm font-semibold text-brand-ink hover:bg-brand-pink-2"
        >
          {pending && <Loader2 aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" />}
          {pending ? "Guardando..." : "Guardar"}
        </Button>
      </div>
      <p
        id={`${id}-feedback`}
        role="status"
        className={`mt-1.5 flex min-h-5 items-center gap-1.5 text-xs ${feedback?.ok ? "text-brand-cyan" : "text-red-300"}`}
      >
        {feedback?.ok && <Check aria-hidden="true" className="size-3.5" />}
        {feedback?.message}
      </p>
    </form>
  );
}
