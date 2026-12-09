-- Nota de la directiva para cada entregable (ADM-04): de 0 a 20, vacia mientras no se califica.
-- La migracion solo agrega columnas y una restriccion; no modifica ni elimina datos existentes.

-- AlterTable
ALTER TABLE "deliverables"
  ADD COLUMN "grade" DOUBLE PRECISION,
  ADD COLUMN "gradedAt" TIMESTAMP(3);

-- La nota debe estar entre 0 y 20.
ALTER TABLE "deliverables"
  ADD CONSTRAINT "deliverables_grade_range" CHECK ("grade" IS NULL OR ("grade" >= 0 AND "grade" <= 20));
