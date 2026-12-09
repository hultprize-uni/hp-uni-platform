// Reglas puras de la revisión de postulaciones (NEC-05, NEC-06, NEC-07). Sin dependencias del framework,
// para poder probarlas con node --test.

export const TEAM_STATUSES = ["PENDIENTE", "ACEPTADA", "RECHAZADA"] as const;
export type TeamStatusValue = (typeof TEAM_STATUSES)[number];

export const TEAM_STATUS_LABELS: Record<TeamStatusValue, string> = {
  PENDIENTE: "Pendiente",
  ACEPTADA: "Aceptada",
  RECHAZADA: "Rechazada",
};

export function parseTeamStatus(value: unknown): TeamStatusValue | null {
  return typeof value === "string" && (TEAM_STATUSES as readonly string[]).includes(value)
    ? (value as TeamStatusValue)
    : null;
}

/**
 * Transiciones permitidas. Un rechazo siempre se puede revertir (NEC-07), así que RECHAZADA puede volver a
 * ACEPTADA. Una postulación aceptada también puede rechazarse. Pasar al mismo estado no es una transición.
 */
export function canTransition(from: TeamStatusValue, to: Exclude<TeamStatusValue, "PENDIENTE">): boolean {
  if (from === to) return false;
  return true;
}

/** Palabras clave de búsqueda: sin espacios sobrantes, sin duplicados, con tope para acotar la consulta. */
export function searchTerms(raw: string | undefined | null, max = 5): string[] {
  if (!raw) return [];
  const terms = raw
    .normalize("NFC")
    .split(/\s+/)
    .map((term) => term.trim().slice(0, 60))
    .filter(Boolean);
  return [...new Set(terms.map((term) => term.toLowerCase()))].slice(0, max);
}

const PASSWORD_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";

/** Contraseña temporal legible (sin caracteres ambiguos). `randomInt` se inyecta para poder probarla. */
export function temporaryPassword(randomInt: (max: number) => number, length = 12): string {
  let value = "";
  for (let index = 0; index < length; index++) value += PASSWORD_ALPHABET[randomInt(PASSWORD_ALPHABET.length)];
  return value;
}
