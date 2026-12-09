import { SURFACE } from "./ui";

const VALUE_TONES = {
  neutral: "text-white",
  success: "text-(--hp-success)",
  warning: "text-brand-yellow",
  danger: "text-(--hp-danger)",
} as const;

type Props = {
  label: string;
  value: number | string;
  hint?: string;
  tone?: keyof typeof VALUE_TONES;
  hintTone?: "muted" | "success" | "danger";
};

const HINT_TONES = { muted: "text-white/55", success: "text-(--hp-success)", danger: "text-[#ff9aa0]" } as const;

/** Cifra principal con su rótulo. Va dentro de un <dl>. */
export function StatCard({ label, value, hint, tone = "neutral", hintTone = "muted" }: Props) {
  return (
    <div className={`${SURFACE} px-4 py-4`}>
      <dt className="text-sm text-white/65">{label}</dt>
      <dd className="mt-1">
        <span className={`block text-3xl font-semibold tabular-nums tracking-tight ${VALUE_TONES[tone]}`}>
          {typeof value === "number" ? value.toLocaleString("es-PE") : value}
        </span>
        {hint && <span className={`mt-1 block text-xs leading-5 ${HINT_TONES[hintTone]}`}>{hint}</span>}
      </dd>
    </div>
  );
}
