-- Etapas del jurado: semifinal y final con los mismos criterios y notas separadas (JUR-02, JUR-03).
--   1. Estado de cada etapa y equipos que compiten en ella.
--   2. Etapa en evaluaciones y asignaciones; lo existente queda en SEMIFINAL.
--   3. Descripción de cada nota en los criterios y rúbrica oficial de las bases 2027.
--   4. RLS: el jurado escribe sus notas solo mientras la etapa está abierta.

CREATE TYPE "CompetitionStage" AS ENUM ('SEMIFINAL', 'FINAL');
CREATE TYPE "StageStatus" AS ENUM ('BLOQUEADA', 'ABIERTA', 'CERRADA');

CREATE TABLE "evaluation_stages" (
    "stage" "CompetitionStage" NOT NULL,
    "status" "StageStatus" NOT NULL DEFAULT 'BLOQUEADA',
    "resultsPublishedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "evaluation_stages_pkey" PRIMARY KEY ("stage")
);

INSERT INTO "evaluation_stages" ("stage", "updatedAt")
VALUES ('SEMIFINAL', CURRENT_TIMESTAMP), ('FINAL', CURRENT_TIMESTAMP);

CREATE TABLE "stage_teams" (
    "stage" "CompetitionStage" NOT NULL,
    "teamId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "stage_teams_pkey" PRIMARY KEY ("stage", "teamId")
);

CREATE INDEX "stage_teams_teamId_idx" ON "stage_teams"("teamId");

ALTER TABLE "stage_teams" ADD CONSTRAINT "stage_teams_teamId_fkey"
  FOREIGN KEY ("teamId") REFERENCES "teams"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "evaluations" ADD COLUMN "stage" "CompetitionStage" NOT NULL DEFAULT 'SEMIFINAL';
DROP INDEX "evaluations_judgeId_teamId_rubricId_key";
CREATE UNIQUE INDEX "evaluations_judgeId_teamId_rubricId_stage_key"
  ON "evaluations"("judgeId", "teamId", "rubricId", "stage");

ALTER TABLE "judge_assignments" ADD COLUMN "stage" "CompetitionStage" NOT NULL DEFAULT 'SEMIFINAL';
DROP INDEX "judge_assignments_judgeId_teamId_key";
CREATE UNIQUE INDEX "judge_assignments_judgeId_teamId_stage_key"
  ON "judge_assignments"("judgeId", "teamId", "stage");

-- Un equipo ya asignado a un jurado compite en la semifinal.
INSERT INTO "stage_teams" ("stage", "teamId")
SELECT DISTINCT 'SEMIFINAL'::"CompetitionStage", "teamId" FROM "judge_assignments";

ALTER TABLE "rubric_criteria" ADD COLUMN "levels" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- ------------------------------------------
-- Rúbrica oficial: sección 6.2 de las bases 2027. Las bases no fijan pesos, por lo que los cuatro valen igual.
-- ------------------------------------------
UPDATE "rubrics" SET "isActive" = false, "updatedAt" = CURRENT_TIMESTAMP WHERE "isActive";

INSERT INTO "rubrics" ("id", "title", "description", "isActive", "updatedAt")
VALUES (
  'rubrica-oncampus-2027',
  'Rúbrica OnCampus 2027',
  'Criterios de selección de las bases oficiales. Cada categoría se califica de 1 a 5 y todas valen lo mismo.',
  true,
  CURRENT_TIMESTAMP
);

INSERT INTO "rubric_criteria" ("id", "rubricId", "name", "description", "maxScore", "weight", "order", "levels", "updatedAt")
VALUES
  (
    'rubrica-2027-equipo', 'rubrica-oncampus-2027', 'Equipo',
    '¿El equipo tiene la experiencia, el compromiso y la diversidad para llevar la idea adelante?', 5, 1, 0,
    ARRAY[
      'Roles desorganizados, poco claros o falta de experiencia.',
      'Organización débil o habilidades insuficientes.',
      'Equipo promedio, con algo de potencial, pero sin cohesión.',
      'Roles claros, habilidades complementarias y buen trabajo en equipo.',
      'Equipo fuerte, bien organizado y con excelente comunicación.'
    ], CURRENT_TIMESTAMP
  ),
  (
    'rubrica-2027-idea', 'rubrica-oncampus-2027', 'Idea',
    '¿La solución es innovadora y responde a un problema real y validado?', 5, 1, 1,
    ARRAY[
      'Problema o solución vagos, sin comentarios de los usuarios.',
      'Problema identificado, solución débil y prototipado mínimo.',
      'Problema claro, solución viable y prototipado limitado pero prometedor.',
      'Fuerte comprensión del problema e integración de los comentarios de los usuarios.',
      'Excelente comprensión y solución, con amplios comentarios de los usuarios.'
    ], CURRENT_TIMESTAMP
  ),
  (
    'rubrica-2027-impacto', 'rubrica-oncampus-2027', 'Impacto',
    '¿Cuánto mejora la vida de las personas y se alinea con los ODS?', 5, 1, 2,
    ARRAY[
      'Sin impacto social ni alineación con los ODS.',
      'Alineado con los ODS, pero sin indicadores medibles.',
      'Alineado con los ODS y con indicadores claros, pero crecimiento de impacto limitado.',
      'Fuerte alineación y potencial de un impacto que crece con los ingresos.',
      'Excelente alineación y un impacto que crece de forma importante con los ingresos.'
    ], CURRENT_TIMESTAMP
  ),
  (
    'rubrica-2027-viabilidad', 'rubrica-oncampus-2027', 'Viabilidad',
    '¿El modelo de negocio es sostenible y escalable?', 5, 1, 3,
    ARRAY[
      'Modelo débil, con pocas probabilidades de ser rentable o viable.',
      'Modelo claro, pero con poca escalabilidad y economía.',
      'Tiene ventaja competitiva o economía unitaria, pero falta una de ellas.',
      'Fuerte ventaja competitiva y potencial de una buena economía unitaria.',
      'Excelente base, economía sólida y alto potencial de disrupción.'
    ], CURRENT_TIMESTAMP
  );

-- ------------------------------------------
-- RLS
-- ------------------------------------------
ALTER TABLE "public"."evaluation_stages" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."stage_teams" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "evaluation_stages_judge_select" ON "public"."evaluation_stages"
  FOR SELECT TO authenticated
  USING (private.current_app_role() = 'JURADO');

CREATE POLICY "evaluation_stages_admin_all" ON "public"."evaluation_stages"
  FOR ALL TO authenticated
  USING (private.current_app_role() = 'ADMIN')
  WITH CHECK (private.current_app_role() = 'ADMIN');

-- Los clasificados se publican desde el servidor; ningún otro rol consulta la tabla.
CREATE POLICY "stage_teams_admin_all" ON "public"."stage_teams"
  FOR ALL TO authenticated
  USING (private.current_app_role() = 'ADMIN')
  WITH CHECK (private.current_app_role() = 'ADMIN');

GRANT SELECT, INSERT, UPDATE, DELETE ON "public"."evaluation_stages", "public"."stage_teams" TO authenticated;

-- El jurado puede escribir la nota de un equipo si lo tiene asignado en esa etapa y la etapa está abierta.
CREATE OR REPLACE FUNCTION private.can_evaluate(target_team_id text, target_stage public."CompetitionStage")
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.judge_assignments a
    JOIN public.users u ON u.id = a."judgeId"
    JOIN public.evaluation_stages s ON s.stage = a.stage
    WHERE a."judgeId" = auth.uid()
      AND a."teamId" = target_team_id
      AND a.stage = target_stage
      AND s.status = 'ABIERTA'
      AND u."role" = 'JURADO'
  )
$$;

REVOKE ALL ON FUNCTION private.can_evaluate(text, public."CompetitionStage") FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.can_evaluate(text, public."CompetitionStage") TO authenticated;

DROP POLICY "evaluations_judge_insert" ON "public"."evaluations";
CREATE POLICY "evaluations_judge_insert" ON "public"."evaluations"
  FOR INSERT TO authenticated
  WITH CHECK ("judgeId" = (SELECT auth.uid()) AND private.can_evaluate("teamId", "stage"));

DROP POLICY "evaluations_judge_update" ON "public"."evaluations";
CREATE POLICY "evaluations_judge_update" ON "public"."evaluations"
  FOR UPDATE TO authenticated
  USING ("judgeId" = (SELECT auth.uid()) AND private.can_evaluate("teamId", "stage"))
  WITH CHECK ("judgeId" = (SELECT auth.uid()) AND private.can_evaluate("teamId", "stage"));

DROP POLICY "evaluation_scores_judge_insert" ON "public"."evaluation_scores";
CREATE POLICY "evaluation_scores_judge_insert" ON "public"."evaluation_scores"
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.evaluations e
    WHERE e.id = "evaluation_scores"."evaluationId"
      AND e."judgeId" = (SELECT auth.uid())
      AND private.can_evaluate(e."teamId", e."stage")
  ));

DROP POLICY "evaluation_scores_judge_update" ON "public"."evaluation_scores";
CREATE POLICY "evaluation_scores_judge_update" ON "public"."evaluation_scores"
  FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.evaluations e
    WHERE e.id = "evaluation_scores"."evaluationId"
      AND e."judgeId" = (SELECT auth.uid())
      AND private.can_evaluate(e."teamId", e."stage")
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.evaluations e
    WHERE e.id = "evaluation_scores"."evaluationId"
      AND e."judgeId" = (SELECT auth.uid())
      AND private.can_evaluate(e."teamId", e."stage")
  ));

-- Una nota enviada se corrige, no se borra: solo un borrador admite quitar puntajes.
DROP POLICY "evaluation_scores_judge_delete" ON "public"."evaluation_scores";
CREATE POLICY "evaluation_scores_judge_delete" ON "public"."evaluation_scores"
  FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.evaluations e
    WHERE e.id = "evaluation_scores"."evaluationId"
      AND e."judgeId" = (SELECT auth.uid())
      AND e."isCompleted" = false
      AND private.can_evaluate(e."teamId", e."stage")
  ));
