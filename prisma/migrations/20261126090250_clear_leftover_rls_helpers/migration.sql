-- "prisma migrate reset" solo limpia el esquema public y conserva las funciones del esquema private,
-- lo que impide repetir la migracion que las mueve. Se eliminan los restos antes de ese paso.
-- Solo actua cuando la funcion aun esta en public; en una base ya migrada no realiza cambios.

DO $$
BEGIN
  IF to_regprocedure('public.current_team_id()') IS NOT NULL THEN
    DROP FUNCTION IF EXISTS private.current_team_id() CASCADE;
    IF to_regnamespace('private') IS NOT NULL THEN
      EXECUTE 'DROP FUNCTION IF EXISTS private.current_app_role() CASCADE';
    END IF;
  END IF;
END
$$;
