// Nombre con el que cada jurado ingresa a su portal (JUR-01). Lógica pura.

/** Mayúsculas, sin tildes ni espacios sobrantes, para que "rosario" y "ROSARIO" sean lo mismo. */
export function normalizeAccessName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .trim()
    .replace(/\s+/g, " ")
    .toUpperCase();
}

const firstWord = (name: string) => normalizeAccessName(name).split(" ")[0];

/** Primer nombre en mayúsculas; si otro jurado lo comparte, el nombre completo de ambos. */
export function accessName(name: string, allNames: readonly string[]): string {
  const first = firstWord(name);
  return allNames.filter((other) => firstWord(other) === first).length > 1 ? normalizeAccessName(name) : first;
}

/**
 * Jurados que corresponden a lo escrito en el acceso. El primer nombre sigue siendo válido aunque después se sume otro
 * jurado con el mismo, porque la invitación ya enviada lo indica; en ese caso la clave decide cuál de ellos ingresa.
 */
export function findByAccessName<T extends { name: string }>(input: string, judges: readonly T[]): T[] {
  const wanted = normalizeAccessName(input);
  if (!wanted) return [];
  const exact = judges.filter((judge) => normalizeAccessName(judge.name) === wanted);
  return exact.length > 0 ? exact : judges.filter((judge) => firstWord(judge.name) === wanted);
}
