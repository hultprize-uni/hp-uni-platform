-- La clave foranea de public.users hacia auth.users impide la introspeccion de Prisma (error P4002),
-- porque el esquema auth no forma parte del datasource. Se reemplaza por un trigger que conserva
-- el borrado en cascada sin crear referencias entre esquemas.

ALTER TABLE "public"."users" DROP CONSTRAINT IF EXISTS "users_id_auth_users_fkey";

CREATE OR REPLACE FUNCTION private.delete_app_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  DELETE FROM public.users WHERE id = OLD.id;
  RETURN OLD;
END
$$;

REVOKE ALL ON FUNCTION private.delete_app_user() FROM PUBLIC;

DROP TRIGGER IF EXISTS "on_auth_user_deleted" ON "auth"."users";

CREATE TRIGGER "on_auth_user_deleted"
  AFTER DELETE ON "auth"."users"
  FOR EACH ROW
  EXECUTE FUNCTION private.delete_app_user();
