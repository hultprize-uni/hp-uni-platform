// Clases compartidas por los botones de la revisión de postulaciones.
const SIZE = { regular: "min-h-10 rounded-none px-4 text-sm", compact: "min-h-9 rounded-none px-3 text-sm" } as const;

export function acceptClass(compact = false): string {
  return `${SIZE[compact ? "compact" : "regular"]} bg-brand-pink font-semibold text-brand-ink hover:bg-brand-pink-2`;
}

export function secondaryClass(compact = false): string {
  return `${SIZE[compact ? "compact" : "regular"]} border-white/20 bg-transparent text-white hover:bg-white/5`;
}
