import "server-only";
import { prisma } from "../prisma.ts";
import { MAX_DELETIONS_PER_RUN, ORPHAN_GRACE_MS, findOrphans } from "./orphans.ts";

// Limpieza de objetos huérfanos del bucket de entregables: archivos subidos que nunca se confirmaron,
// borrados fallidos al reemplazar y objetos de equipos eliminados. Compara el bucket con la tabla `deliverables`.

const BATCH_SIZE = 100;
const SCAN_LIMIT = 1000;

export type CleanupResult = {
  scanned: number;
  orphans: number;
  deleted: number;
  dryRun: boolean;
  truncated: boolean;
};

/**
 * Elimina (o solo cuenta, con `dryRun`) los objetos huérfanos. `remove` debe borrar mediante la API de Storage;
 * nunca se borran filas de `storage.objects` directamente. Es idempotente: una ejecución repetida no hace nada nuevo.
 */
export async function cleanupOrphanedDeliverables(options: {
  bucket: string;
  remove: (paths: string[]) => Promise<boolean>;
  dryRun?: boolean;
  now?: Date;
}): Promise<CleanupResult> {
  const now = options.now ?? new Date();
  const cutoff = new Date(now.getTime() - ORPHAN_GRACE_MS);

  const rows = await prisma.$queryRaw<{ name: string; created_at: Date }[]>`
    SELECT name, created_at FROM storage.objects
    WHERE bucket_id = ${options.bucket} AND created_at <= ${cutoff}
    ORDER BY created_at ASC
    LIMIT ${SCAN_LIMIT}`;

  const references = await prisma.deliverable.findMany({
    where: { fileUrl: { in: rows.map((row) => row.name) } },
    select: { fileUrl: true },
  });
  const orphans = findOrphans(
    rows.map((row) => ({ name: row.name, createdAt: row.created_at })),
    new Set(references.map((reference) => reference.fileUrl)),
    now,
  );

  const batch = orphans.slice(0, MAX_DELETIONS_PER_RUN);
  let deleted = 0;
  if (!options.dryRun) {
    for (let index = 0; index < batch.length; index += BATCH_SIZE) {
      const chunk = batch.slice(index, index + BATCH_SIZE);
      if (await options.remove(chunk)) deleted += chunk.length;
    }
  }
  return { scanned: rows.length, orphans: orphans.length, deleted, dryRun: Boolean(options.dryRun), truncated: orphans.length > batch.length };
}

/** Objetos del equipo en un entregable que no son el vigente: subidas confirmadas a medias o por limpiar. */
export async function countStrandedUploads(options: {
  bucket: string;
  teamId: string;
  key: string;
  currentPath: string | null;
}): Promise<number> {
  const prefix = `${options.teamId}/${options.key}/`;
  const rows = await prisma.$queryRaw<{ name: string }[]>`
    SELECT name FROM storage.objects
    WHERE bucket_id = ${options.bucket} AND starts_with(name, ${prefix})
    LIMIT 50`;
  return rows.filter((row) => row.name !== options.currentPath).length;
}
