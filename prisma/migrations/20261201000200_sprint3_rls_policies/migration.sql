-- Politicas RLS del Sprint 3:
--   1. Tablas nuevas: judge_assignments y site_content.
--   2. El jurado accede solo a los equipos asignados (RF-28, RF-30).
--   3. El equipo no puede escribir los campos de revision del administrador (RF-38).

CREATE OR REPLACE FUNCTION private.is_assigned_judge(target_team_id text)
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
    WHERE a."judgeId" = auth.uid()
      AND a."teamId" = target_team_id
      AND u."role" = 'JURADO'
  )
$$;

REVOKE ALL ON FUNCTION private.is_assigned_judge(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.is_assigned_judge(text) TO authenticated;

-- ------------------------------------------
-- judge_assignments
-- ------------------------------------------
ALTER TABLE "public"."judge_assignments" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "judge_assignments_judge_select" ON "public"."judge_assignments"
  FOR SELECT TO authenticated
  USING ("judgeId" = (SELECT auth.uid()));

CREATE POLICY "judge_assignments_admin_all" ON "public"."judge_assignments"
  FOR ALL TO authenticated
  USING (private.current_app_role() = 'ADMIN')
  WITH CHECK (private.current_app_role() = 'ADMIN');

-- ------------------------------------------
-- site_content (contenido publico del Home)
-- ------------------------------------------
ALTER TABLE "public"."site_content" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "site_content_public_select" ON "public"."site_content"
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "site_content_admin_all" ON "public"."site_content"
  FOR ALL TO authenticated
  USING (private.current_app_role() = 'ADMIN')
  WITH CHECK (private.current_app_role() = 'ADMIN');

GRANT SELECT ON "public"."site_content" TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON "public"."judge_assignments", "public"."site_content" TO authenticated;

-- ------------------------------------------
-- Acceso del jurado limitado a equipos asignados
-- ------------------------------------------
DROP POLICY "teams_select_staff" ON "public"."teams";

-- El administrador conserva el acceso mediante "teams_admin_all".
CREATE POLICY "teams_select_assigned_judge" ON "public"."teams"
  FOR SELECT TO authenticated
  USING (private.is_assigned_judge(id));

DROP POLICY "deliverables_select_jury" ON "public"."deliverables";

CREATE POLICY "deliverables_select_assigned_judge" ON "public"."deliverables"
  FOR SELECT TO authenticated
  USING (private.is_assigned_judge("teamId"));

DROP POLICY "evaluations_judge_insert" ON "public"."evaluations";

CREATE POLICY "evaluations_judge_insert" ON "public"."evaluations"
  FOR INSERT TO authenticated
  WITH CHECK ("judgeId" = (SELECT auth.uid()) AND private.is_assigned_judge("teamId"));

DROP POLICY "evaluations_judge_update" ON "public"."evaluations";

-- Una evaluacion finalizada no se modifica.
CREATE POLICY "evaluations_judge_update" ON "public"."evaluations"
  FOR UPDATE TO authenticated
  USING ("judgeId" = (SELECT auth.uid()) AND "isCompleted" = false AND private.is_assigned_judge("teamId"))
  WITH CHECK ("judgeId" = (SELECT auth.uid()) AND private.is_assigned_judge("teamId"));

DROP POLICY "evaluation_scores_judge_write" ON "public"."evaluation_scores";

CREATE POLICY "evaluation_scores_judge_insert" ON "public"."evaluation_scores"
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.evaluations e
    WHERE e.id = "evaluation_scores"."evaluationId"
      AND e."judgeId" = (SELECT auth.uid())
      AND e."isCompleted" = false
      AND private.is_assigned_judge(e."teamId")
  ));

CREATE POLICY "evaluation_scores_judge_update" ON "public"."evaluation_scores"
  FOR UPDATE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.evaluations e
    WHERE e.id = "evaluation_scores"."evaluationId"
      AND e."judgeId" = (SELECT auth.uid())
      AND e."isCompleted" = false
      AND private.is_assigned_judge(e."teamId")
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.evaluations e
    WHERE e.id = "evaluation_scores"."evaluationId"
      AND e."judgeId" = (SELECT auth.uid())
      AND e."isCompleted" = false
      AND private.is_assigned_judge(e."teamId")
  ));

CREATE POLICY "evaluation_scores_judge_delete" ON "public"."evaluation_scores"
  FOR DELETE TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.evaluations e
    WHERE e.id = "evaluation_scores"."evaluationId"
      AND e."judgeId" = (SELECT auth.uid())
      AND e."isCompleted" = false
      AND private.is_assigned_judge(e."teamId")
  ));

-- ------------------------------------------
-- El equipo no escribe los campos de revision
-- ------------------------------------------
DROP POLICY "deliverables_team_insert" ON "public"."deliverables";

CREATE POLICY "deliverables_team_insert" ON "public"."deliverables"
  FOR INSERT TO authenticated
  WITH CHECK (
    "teamId" = private.current_team_id()
    AND status <> 'RECIBIDO'
    AND "reviewStatus" = 'SIN_REVISAR'
    AND "reviewNotes" IS NULL
    AND "reviewedAt" IS NULL
  );

DROP POLICY "deliverables_team_update" ON "public"."deliverables";

CREATE POLICY "deliverables_team_update" ON "public"."deliverables"
  FOR UPDATE TO authenticated
  USING ("teamId" = private.current_team_id() AND status <> 'RECIBIDO')
  WITH CHECK (
    "teamId" = private.current_team_id()
    AND status <> 'RECIBIDO'
    AND "reviewStatus" = 'SIN_REVISAR'
    AND "reviewNotes" IS NULL
    AND "reviewedAt" IS NULL
  );
