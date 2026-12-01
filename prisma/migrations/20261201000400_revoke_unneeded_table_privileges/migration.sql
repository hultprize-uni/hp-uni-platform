-- Algunos proyectos de Supabase conceden por defecto TRUNCATE, REFERENCES, TRIGGER y MAINTAIN
-- a anon y authenticated. TRUNCATE no esta sujeto a RLS. La aplicacion no requiere ninguno.
-- Los grants de lectura y escritura definidos en migraciones anteriores se conservan.

ALTER DEFAULT PRIVILEGES IN SCHEMA "public" REVOKE ALL ON TABLES FROM anon, authenticated;

REVOKE TRUNCATE, REFERENCES, TRIGGER ON ALL TABLES IN SCHEMA "public" FROM anon, authenticated;

-- El privilegio MAINTAIN existe a partir de PostgreSQL 17.
DO $$
BEGIN
  IF current_setting('server_version_num')::int >= 170000 THEN
    EXECUTE 'REVOKE MAINTAIN ON ALL TABLES IN SCHEMA public FROM anon, authenticated';
  END IF;
END
$$;
