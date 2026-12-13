type Props = { id?: string; title: string; description?: string; as?: "h1" | "h2"; className?: string };

/** Título de página o de bloque del portal, con descripción opcional. */
export function SectionTitle({ id, title, description, as: Tag = "h2", className = "" }: Props) {
  return (
    <div className={className}>
      <Tag id={id} className={Tag === "h1" ? "text-3xl font-semibold tracking-tight sm:text-4xl" : "text-lg font-semibold"}>{title}</Tag>
      {description && <p className="mt-1.5 max-w-2xl text-sm leading-6 text-white/65">{description}</p>}
    </div>
  );
}
