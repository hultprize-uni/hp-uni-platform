-- Pruebas de las politicas RLS por rol.
-- Todos los datos se crean dentro de una transaccion que termina en ROLLBACK.
-- Un fallo interrumpe la ejecucion con el mensaje "FAILED: ...".
--
-- Ejecucion contra una base de desarrollo con las migraciones aplicadas:
--   psql "$DIRECT_URL" -v ON_ERROR_STOP=1 -f tests/rls/policies.test.sql

BEGIN;

CREATE FUNCTION pg_temp.act_as(uid text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  PERFORM set_config('request.jwt.claim.sub', uid, true);
END $$;

CREATE FUNCTION pg_temp.visible(table_name text) RETURNS bigint LANGUAGE plpgsql AS $$
DECLARE total bigint;
BEGIN
  EXECUTE format('SELECT count(*) FROM public.%I', table_name) INTO total;
  RETURN total;
END $$;

-- Verdadero si la sentencia es rechazada por permisos o no afecta ninguna fila.
CREATE FUNCTION pg_temp.denied(statement text) RETURNS boolean LANGUAGE plpgsql AS $$
DECLARE affected bigint;
BEGIN
  EXECUTE statement;
  GET DIAGNOSTICS affected = ROW_COUNT;
  IF affected = 0 THEN RETURN true; END IF;
  RAISE EXCEPTION 'FAILED: statement was allowed: %', statement;
EXCEPTION WHEN insufficient_privilege THEN
  RETURN true;
END $$;

CREATE FUNCTION pg_temp.check_that(condition boolean, label text) RETURNS text LANGUAGE plpgsql AS $$
BEGIN
  IF condition IS NOT TRUE THEN RAISE EXCEPTION 'FAILED: %', label; END IF;
  RETURN 'ok: ' || label;
END $$;

-- ------------------------------------------
-- Datos de prueba
--   1 postulante (equipo t1)   2 postulante sin equipo   3 jurado
--   4 administrador            5 postulante (equipo t2)  6 segundo jurado
-- ------------------------------------------
INSERT INTO auth.users (id)
SELECT ('00000000-0000-4000-8000-00000000000' || n)::uuid FROM generate_series(1, 6) AS n;

INSERT INTO public.teams (id, name, "updatedAt") VALUES ('t1', 'Team 1', now()), ('t2', 'Team 2', now());

-- Las migraciones insertan contenido publicado. Se retira dentro de esta transacción, que termina en ROLLBACK, para
-- que los conteos dependan solo de los datos de la prueba.
DELETE FROM public.past_winners;
DELETE FROM public.organizer_profiles;
DELETE FROM public.partners;
DELETE FROM public.timeline_events;
DELETE FROM public.site_content;
DELETE FROM public.rubrics;

INSERT INTO public.users (id, name, email, "role", "teamId", "isLeader", "updatedAt") VALUES
  ('00000000-0000-4000-8000-000000000001', 'A', 'a@rls.test', 'POSTULANTE', 't1', true, now()),
  ('00000000-0000-4000-8000-000000000002', 'B', 'b@rls.test', 'POSTULANTE', NULL, false, now()),
  ('00000000-0000-4000-8000-000000000003', 'J', 'j@rls.test', 'JURADO', NULL, false, now()),
  ('00000000-0000-4000-8000-000000000004', 'M', 'm@rls.test', 'ADMIN', NULL, false, now()),
  ('00000000-0000-4000-8000-000000000005', 'C', 'c@rls.test', 'POSTULANTE', 't2', true, now()),
  ('00000000-0000-4000-8000-000000000006', 'K', 'k@rls.test', 'JURADO', NULL, false, now());

INSERT INTO public.deliverables (id, title, "fileType", "fileUrl", status, "teamId", "updatedAt") VALUES
  ('d1', 'D1', 'PDF', 'u1', 'PENDIENTE', 't1', now()),
  ('d2', 'D2', 'PDF', 'u2', 'PENDIENTE', 't2', now());
INSERT INTO public.rubrics (id, title, "updatedAt") VALUES ('r1', 'R1', now());
INSERT INTO public.rubric_criteria (id, "rubricId", name, "maxScore", "updatedAt") VALUES ('c1', 'r1', 'C1', 10, now());
INSERT INTO public.judge_assignments (id, "judgeId", "teamId") VALUES
  ('a1', '00000000-0000-4000-8000-000000000003', 't1'),
  ('a2', '00000000-0000-4000-8000-000000000006', 't2');
UPDATE public.evaluation_stages SET status = 'ABIERTA' WHERE stage = 'SEMIFINAL';
INSERT INTO public.stage_teams (stage, "teamId") VALUES ('SEMIFINAL', 't1'), ('SEMIFINAL', 't2');
INSERT INTO public.site_content (key, value, "updatedAt") VALUES ('home', '{}'::jsonb, now());
INSERT INTO public.evaluations (id, "judgeId", "teamId", "rubricId", "updatedAt") VALUES
  ('e1', '00000000-0000-4000-8000-000000000003', 't1', 'r1', now()),
  ('e2', '00000000-0000-4000-8000-000000000006', 't2', 'r1', now());
INSERT INTO public.evaluation_scores (id, "evaluationId", "criterionId", score) VALUES
  ('s1', 'e1', 'c1', 5), ('s2', 'e2', 'c1', 6);
INSERT INTO public.timeline_events (id, title, description, date, "updatedAt") VALUES ('tl1', 'T', 'D', now(), now());
INSERT INTO public.partners (id, name, "logoUrl", "updatedAt") VALUES ('p1', 'P', 'logo', now());
INSERT INTO public.organizer_profiles (id, name, role, "group", "updatedAt") VALUES ('o1', 'O', 'Director', 'CAMPUS', now());
INSERT INTO public.past_winners (id, edition, place, "teamName", description, "updatedAt") VALUES ('w1', 2026, 1, 'W', 'D', now());
INSERT INTO public.past_winner_members (id, "winnerId", name) VALUES ('wm1', 'w1', 'M');

SET LOCAL ROLE authenticated;

-- Postulante con equipo
SELECT pg_temp.act_as('00000000-0000-4000-8000-000000000001');
SELECT pg_temp.check_that(pg_temp.visible('users') = 1, 'postulante sees own user only');
SELECT pg_temp.check_that(pg_temp.visible('teams') = 1, 'postulante sees own team only');
SELECT pg_temp.check_that(pg_temp.visible('deliverables') = 1, 'postulante sees own deliverables only');
SELECT pg_temp.check_that(pg_temp.visible('rubric_criteria') = 0, 'postulante cannot read rubrics');
SELECT pg_temp.check_that(pg_temp.visible('evaluations') = 0, 'postulante cannot read evaluations');
SELECT pg_temp.check_that(pg_temp.denied($q$INSERT INTO public.deliverables (id, title, "fileType", "fileUrl", "teamId", "updatedAt") VALUES ('dx', 'X', 'PDF', 'u', 't2', now())$q$), 'postulante cannot upload for another team');
SELECT pg_temp.check_that(pg_temp.denied($q$UPDATE public.deliverables SET "reviewStatus" = 'VALIDO' WHERE id = 'd1'$q$), 'postulante cannot approve own deliverable');
SELECT pg_temp.check_that(pg_temp.visible('judge_assignments') = 0, 'postulante cannot read judge assignments');
SELECT pg_temp.check_that(pg_temp.denied($q$UPDATE public.site_content SET value = '{"x":1}' WHERE key = 'home'$q$), 'postulante cannot edit site content');
SELECT pg_temp.check_that(pg_temp.visible('organizer_profiles') = 1, 'postulante reads organizers');
SELECT pg_temp.check_that(pg_temp.denied($q$UPDATE public.organizer_profiles SET name = 'X' WHERE id = 'o1'$q$), 'postulante cannot edit organizers');
SELECT pg_temp.check_that(pg_temp.denied($q$DELETE FROM public.past_winners WHERE id = 'w1'$q$), 'postulante cannot delete winners');
SELECT pg_temp.check_that(pg_temp.denied($q$INSERT INTO public.past_winner_members (id, "winnerId", name) VALUES ('wmx', 'w1', 'X')$q$), 'postulante cannot add winner members');
SELECT pg_temp.check_that(pg_temp.denied($q$UPDATE public.users SET "role" = 'ADMIN' WHERE id = '00000000-0000-4000-8000-000000000001'$q$), 'postulante cannot promote own role');
SELECT pg_temp.check_that(pg_temp.denied($q$UPDATE public.users SET "teamId" = 't2' WHERE id = '00000000-0000-4000-8000-000000000001'$q$), 'postulante cannot change own team');
SELECT pg_temp.check_that(pg_temp.denied($q$UPDATE public.users SET email = 'other@rls.test' WHERE id = '00000000-0000-4000-8000-000000000001'$q$), 'postulante cannot change own email');
UPDATE public.users SET phone = '999999999' WHERE id = '00000000-0000-4000-8000-000000000001';
SELECT pg_temp.check_that(
  EXISTS (SELECT 1 FROM public.users WHERE phone = '999999999'),
  'postulante can edit own contact data'
);
INSERT INTO public.deliverables (id, title, "fileType", "fileUrl", "teamId", "updatedAt") VALUES ('dy', 'Y', 'PDF', 'u', 't1', now());
SELECT pg_temp.check_that(pg_temp.visible('deliverables') = 2, 'postulante can upload for own team');

-- Postulante sin equipo
SELECT pg_temp.act_as('00000000-0000-4000-8000-000000000002');
SELECT pg_temp.check_that(pg_temp.visible('deliverables') = 0, 'postulante without team sees no deliverables');
SELECT pg_temp.check_that(pg_temp.visible('teams') = 0, 'postulante without team sees no teams');
SELECT pg_temp.check_that(pg_temp.visible('users') = 1, 'postulante without team sees own user only');

-- Jurado
SELECT pg_temp.act_as('00000000-0000-4000-8000-000000000003');
SELECT pg_temp.check_that(pg_temp.visible('evaluations') = 1, 'judge sees own evaluations only');
SELECT pg_temp.check_that(pg_temp.visible('evaluation_scores') = 1, 'judge sees own scores only');
SELECT pg_temp.check_that(pg_temp.visible('rubric_criteria') = 1, 'judge reads rubrics');
SELECT pg_temp.check_that(pg_temp.visible('teams') = 1, 'judge sees assigned teams only');
SELECT pg_temp.check_that(pg_temp.visible('deliverables') = 2, 'judge sees deliverables of assigned teams only');
SELECT pg_temp.check_that(pg_temp.visible('judge_assignments') = 1, 'judge sees own assignments only');
SELECT pg_temp.check_that(pg_temp.denied($q$INSERT INTO public.evaluations (id, "judgeId", "teamId", "rubricId", "updatedAt") VALUES ('e3', '00000000-0000-4000-8000-000000000003', 't2', 'r1', now())$q$), 'judge cannot evaluate an unassigned team');
UPDATE public.evaluation_scores SET score = 7 WHERE id = 's1';
SELECT pg_temp.check_that((SELECT score FROM public.evaluation_scores WHERE id = 's1') = 7, 'judge edits a draft score');
UPDATE public.evaluations SET "isCompleted" = true WHERE id = 'e1';
SELECT pg_temp.check_that((SELECT "isCompleted" FROM public.evaluations WHERE id = 'e1'), 'judge submits own evaluation');
UPDATE public.evaluation_scores SET score = 8 WHERE id = 's1';
SELECT pg_temp.check_that((SELECT score FROM public.evaluation_scores WHERE id = 's1') = 8, 'judge corrects a submitted score while the stage is open');
SELECT pg_temp.check_that(pg_temp.denied($q$DELETE FROM public.evaluation_scores WHERE id = 's1'$q$), 'judge cannot delete a submitted score');
SELECT pg_temp.check_that(pg_temp.denied($q$INSERT INTO public.evaluations (id, "judgeId", "teamId", "rubricId", stage, "updatedAt") VALUES ('e5', '00000000-0000-4000-8000-000000000003', 't1', 'r1', 'FINAL', now())$q$), 'judge cannot evaluate a stage without assignment');
SELECT pg_temp.check_that(pg_temp.visible('stage_teams') = 0, 'judge cannot read stage teams');
SELECT pg_temp.check_that(pg_temp.denied($q$UPDATE public.evaluation_stages SET status = 'CERRADA' WHERE stage = 'SEMIFINAL'$q$), 'judge cannot change a stage');
SELECT pg_temp.check_that(pg_temp.denied($q$INSERT INTO public.evaluations (id, "judgeId", "teamId", "rubricId", "updatedAt") VALUES ('e4', '00000000-0000-4000-8000-000000000004', 't2', 'r1', now())$q$), 'judge cannot evaluate on behalf of another user');
SELECT pg_temp.check_that(pg_temp.denied($q$INSERT INTO public.evaluation_scores (id, "evaluationId", "criterionId", score) VALUES ('s3', 'e2', 'c1', 1)$q$), 'judge cannot score another judge evaluation');

-- Jurado con la etapa cerrada
RESET ROLE;
UPDATE public.evaluation_stages SET status = 'CERRADA' WHERE stage = 'SEMIFINAL';
SET LOCAL ROLE authenticated;
SELECT pg_temp.act_as('00000000-0000-4000-8000-000000000003');
SELECT pg_temp.check_that(pg_temp.denied($q$UPDATE public.evaluation_scores SET score = 1 WHERE id = 's1'$q$), 'judge cannot change a score after closing');
SELECT pg_temp.check_that(pg_temp.denied($q$UPDATE public.evaluations SET feedback = 'x' WHERE id = 'e1'$q$), 'judge cannot change an evaluation after closing');

-- Administrador
SELECT pg_temp.act_as('00000000-0000-4000-8000-000000000004');
SELECT pg_temp.check_that(pg_temp.visible('users') = 6, 'admin sees every user');
SELECT pg_temp.check_that(pg_temp.visible('evaluations') = 2, 'admin sees every evaluation');
SELECT pg_temp.check_that(pg_temp.visible('deliverables') = 3, 'admin sees every deliverable');
INSERT INTO public.organizer_profiles (id, name, role, "group", "updatedAt") VALUES ('o2', 'O2', 'Director de TI', 'AREA', now());
UPDATE public.past_winners SET "teamName" = 'W2' WHERE id = 'w1';
INSERT INTO public.past_winner_members (id, "winnerId", name) VALUES ('wm2', 'w1', 'M2');
SELECT pg_temp.check_that(
  pg_temp.visible('organizer_profiles') = 2
  AND (SELECT "teamName" FROM public.past_winners WHERE id = 'w1') = 'W2'
  AND pg_temp.visible('past_winner_members') = 2,
  'admin manages organizers and winners'
);
DELETE FROM public.past_winners WHERE id = 'w1';
SELECT pg_temp.check_that(pg_temp.visible('past_winner_members') = 0, 'deleting a winner removes its members');

-- Otro equipo
SELECT pg_temp.act_as('00000000-0000-4000-8000-000000000005');
SELECT pg_temp.check_that(pg_temp.visible('deliverables') = 1, 'second team sees own deliverables only');

-- Anonimo
RESET ROLE;
SELECT set_config('request.jwt.claims', '', true);
SELECT set_config('request.jwt.claim.sub', '', true);
SET LOCAL ROLE anon;
SELECT pg_temp.check_that(pg_temp.visible('timeline_events') = 1, 'anonymous reads timeline');
SELECT pg_temp.check_that(pg_temp.visible('partners') = 1, 'anonymous reads partners');
SELECT pg_temp.check_that(pg_temp.visible('site_content') = 1, 'anonymous reads site content');
SELECT pg_temp.check_that(pg_temp.visible('organizer_profiles') = 2, 'anonymous reads organizers');
SELECT pg_temp.check_that(pg_temp.denied($q$INSERT INTO public.organizer_profiles (id, name, role, "group", "updatedAt") VALUES ('o9', 'X', 'X', 'AREA', now())$q$), 'anonymous cannot write organizers');
SELECT pg_temp.check_that(pg_temp.denied($q$INSERT INTO public.past_winners (id, edition, place, "teamName", description, "updatedAt") VALUES ('w9', 2025, 1, 'X', 'X', now())$q$), 'anonymous cannot write winners');
SELECT pg_temp.check_that(pg_temp.denied('SELECT * FROM public.judge_assignments'), 'anonymous cannot read judge assignments');
SELECT pg_temp.check_that(pg_temp.denied('SELECT * FROM public.users'), 'anonymous cannot read users');
SELECT pg_temp.check_that(pg_temp.denied('SELECT * FROM public.deliverables'), 'anonymous cannot read deliverables');
SELECT pg_temp.check_that(pg_temp.denied('SELECT * FROM public._prisma_migrations'), 'anonymous cannot read migration history');
RESET ROLE;

-- TRUNCATE no esta sujeto a RLS: los roles de la Data API no deben tenerlo.
SELECT pg_temp.check_that(
  NOT EXISTS (
    SELECT 1
    FROM pg_tables t, unnest(ARRAY['anon', 'authenticated']) AS r(role_name),
         unnest(ARRAY['TRUNCATE', 'REFERENCES', 'TRIGGER']) AS p(privilege)
    WHERE t.schemaname = 'public'
      AND has_table_privilege(r.role_name, format('public.%I', t.tablename), p.privilege)
  ),
  'data api roles have no truncate, references or trigger privileges'
);

-- El borrado de la cuenta de Auth elimina el usuario de la aplicacion
DELETE FROM auth.users WHERE id = '00000000-0000-4000-8000-000000000002';
SELECT pg_temp.check_that(
  NOT EXISTS (SELECT 1 FROM public.users WHERE id = '00000000-0000-4000-8000-000000000002'),
  'deleting the auth account removes the application user'
);

ROLLBACK;
