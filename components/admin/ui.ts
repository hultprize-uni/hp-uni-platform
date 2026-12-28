// Clases compartidas del panel. Los colores de superficie se definen en theme.module.css.

export const PAGE = "mx-auto w-full max-w-6xl px-4 pb-16 pt-7 sm:px-8 lg:pt-10";

export const SURFACE = "rounded border border-white/10 bg-(--hp-panel)";

const BASE =
  "inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded px-4 text-sm font-semibold transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0";

export const BUTTON = {
  primary: `${BASE} bg-brand-pink text-brand-ink hover:bg-brand-pink-2`,
  secondary: `${BASE} border border-white/15 bg-(--hp-raised) text-white hover:border-white/35`,
  ghost: `${BASE} text-white/80 hover:bg-white/5 hover:text-white`,
  danger: `${BASE} bg-(--hp-danger) text-brand-ink hover:brightness-110`,
} as const;

export const ICON_BUTTON =
  "inline-flex size-10 shrink-0 items-center justify-center rounded text-white/70 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-offset-[-2px]! disabled:pointer-events-none disabled:opacity-30 [&_svg]:size-4";

export const FIELD =
  "h-11 w-full rounded border border-white/15 bg-black/25 px-3 text-base text-white outline-none transition-colors placeholder:text-white/50 hover:border-white/30 focus-visible:border-brand-pink focus-visible:outline-none! aria-invalid:border-(--hp-danger) sm:text-sm";

export const TH = "px-4 py-3 text-left text-xs font-medium text-white/60";

export const chipClass = (active: boolean): string =>
  `inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-full border px-4 text-sm transition-colors ${
    active
      ? "border-brand-pink bg-brand-pink/15 text-white"
      : "border-white/15 text-white/70 hover:border-white/35 hover:text-white"
  }`;

export type Tone = "neutral" | "success" | "warning" | "danger" | "info" | "brand";

const TONES: Record<Tone, string> = {
  neutral: "bg-white/[0.07] text-white/70",
  success: "bg-(--hp-success)/15 text-(--hp-success)",
  warning: "bg-brand-yellow/15 text-brand-yellow",
  danger: "bg-(--hp-danger)/15 text-[#ff9aa0]",
  info: "bg-brand-cyan/15 text-brand-cyan",
  brand: "bg-brand-pink/15 text-brand-pink-3",
};

export const pillClass = (tone: Tone): string =>
  `inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${TONES[tone]}`;
