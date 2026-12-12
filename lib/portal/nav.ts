// Secciones del portal del participante, en el orden de la barra superior.

export const PORTAL_LINKS = [
  { href: "/portal", label: "Inicio", exact: true },
  { href: "/portal/equipo", label: "Equipo", exact: false },
  { href: "/portal/entregables", label: "Entregables", exact: false },
  { href: "/portal/fase-final", label: "Fase final", exact: false },
  { href: "/portal/bases", label: "Bases", exact: false },
] as const;

/** Enlace público al documento de bases; vacío mientras la organización no lo publique. */
export function basesUrl(): string | null {
  const value = process.env.PORTAL_BASES_URL?.trim();
  return value && /^https:\/\//i.test(value) ? value : null;
}
