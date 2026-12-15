-- Un código de alumno UNI identifica a una sola persona. La validación del registro ya lo comprueba;
-- este índice cubre además dos envíos simultáneos.
--
-- La migración falla sin aplicar cambios si existen códigos repetidos. Para localizarlos:
--   SELECT upper(btrim("universityCode")) AS code, count(*) FROM "public"."users"
--   WHERE btrim("universityCode") <> '' GROUP BY 1 HAVING count(*) > 1;

-- Normalizar los valores existentes al formato que guarda la aplicación: mayúsculas y NULL si está vacío.
UPDATE "public"."users"
SET "universityCode" = NULLIF(upper(btrim("universityCode")), '')
WHERE "universityCode" IS DISTINCT FROM NULLIF(upper(btrim("universityCode")), '');

CREATE UNIQUE INDEX "users_universityCode_key" ON "public"."users"("universityCode");
