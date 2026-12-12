// Reglas puras de la revisión de postulaciones (NEC-05, NEC-06, NEC-07). Sin dependencias del framework,
// para poder probarlas con node --test.

export const TEAM_STATUSES = ["PENDIENTE", "ACEPTADA", "RECHAZADA"] as const;
export type TeamStatusValue = (typeof TEAM_STATUSES)[number];

export const TEAM_STATUS_LABELS: Record<TeamStatusValue, string> = {
  PENDIENTE: "Pendiente",
  ACEPTADA: "Aceptada",
  RECHAZADA: "Rechazada",
};

/** Tipo de inscripción para separar los equipos de las personas que se inscribieron solas. */
export const TEAM_KINDS = ["equipos", "individuales"] as const;
export type TeamKind = (typeof TEAM_KINDS)[number];

export function parseTeamKind(value: unknown): TeamKind | null {
  return typeof value === "string" && (TEAM_KINDS as readonly string[]).includes(value) ? (value as TeamKind) : null;
}

/** Un equipo se admite con al menos 2 integrantes; una persona inscrita sola primero debe formar equipo. */
export const MIN_ADMISSION_MEMBERS = 2;

export function canAdmit(memberCount: number): boolean {
  return memberCount >= MIN_ADMISSION_MEMBERS;
}

export const NEEDS_TEAM_MESSAGE =
  "Una inscripción individual no se puede admitir sola: un equipo necesita al menos 2 integrantes. Fórmalo desde Formar equipos.";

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
