const TINTS = [
  "bg-brand-pink/25 text-brand-pink-4",
  "bg-brand-cyan/20 text-brand-cyan",
  "bg-brand-purple/45 text-brand-pink-5",
  "bg-brand-yellow/20 text-brand-yellow",
];

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const first = words[0]?.[0] ?? "?";
  const second = words.length > 1 ? words[1][0] : "";
  return (first + second).toUpperCase();
}

/** Iniciales sobre un tinte estable para cada nombre; decorativo, porque el nombre siempre acompaña. */
export function Avatar({ name, className = "size-9 text-xs" }: { name: string; className?: string }) {
  const hash = [...name].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-full font-semibold ${TINTS[hash % TINTS.length]} ${className}`}>
      {initials(name)}
    </span>
  );
}
