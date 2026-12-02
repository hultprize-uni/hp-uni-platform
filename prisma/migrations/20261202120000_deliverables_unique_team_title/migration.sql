-- Un entregable por equipo y titulo (evita filas duplicadas por cargas simultaneas).
-- La migracion no elimina datos: si existen duplicados, se detiene para que se consoliden manualmente.

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM "deliverables" GROUP BY "teamId", "title" HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Existen entregables duplicados por equipo y titulo; consolidarlos antes de aplicar esta migracion.';
  END IF;
END
$$;

-- CreateIndex
CREATE UNIQUE INDEX "deliverables_teamId_title_key" ON "deliverables"("teamId", "title");
