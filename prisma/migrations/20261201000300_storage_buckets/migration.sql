-- Buckets de Supabase Storage utilizados por la aplicacion (RF-24, RF-36, RNF-06).
--   deliverables: privado. Los archivos se leen con URL firmadas generadas en el servidor.
--   partners:     publico. Solo logos de aliados.
-- No se definen politicas en storage.objects: unicamente el servidor (service_role) escribe y firma.
-- La migracion no realiza cambios en bases sin Supabase Storage.

DO $$
BEGIN
  IF to_regclass('storage.buckets') IS NOT NULL THEN
    INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    VALUES
      (
        'deliverables', 'deliverables', false, 10485760,
        ARRAY['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
      ),
      (
        'partners', 'partners', true, 2097152,
        ARRAY['image/png', 'image/jpeg', 'image/webp']
      )
    ON CONFLICT (id) DO UPDATE SET
      public = EXCLUDED.public,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;
  END IF;
END
$$;
