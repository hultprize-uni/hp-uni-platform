// Reglas puras para detectar objetos huérfanos en el bucket de entregables. Sin Prisma ni Storage: se prueban con node --test.

// Una URL firmada de subida es válida 2 horas; la gracia la supera para no borrar subidas en curso.
export const ORPHAN_GRACE_MS = 3 * 60 * 60 * 1000;
export const MAX_DELETIONS_PER_RUN = 200;
// Objetos sin referenciar que un equipo puede acumular en un entregable antes de bloquear nuevas solicitudes.
export const MAX_STRANDED_PER_SLOT = 10;

export type StoredObject = { name: string; createdAt: Date };

// Solo se consideran los objetos con el formato que genera la aplicación (`equipo/entregable/sello.ext`):
// un archivo ajeno colocado a mano en el bucket nunca se elimina.
const MANAGED_PATH = /^[^/]+\/[a-z0-9-]+\/\d{10,16}\.(pdf|docx)$/;

export function isManagedPath(name: string): boolean {
  return MANAGED_PATH.test(name);
}

/** Rutas de objetos propios, anteriores al periodo de gracia y que ningún entregable referencia. */
export function findOrphans(
  objects: readonly StoredObject[],
  referenced: ReadonlySet<string>,
  now: Date,
  graceMs: number = ORPHAN_GRACE_MS,
): string[] {
  const cutoff = now.getTime() - graceMs;
  return objects
    .filter((object) => isManagedPath(object.name) && !referenced.has(object.name) && object.createdAt.getTime() <= cutoff)
    .map((object) => object.name)
    .sort();
}
