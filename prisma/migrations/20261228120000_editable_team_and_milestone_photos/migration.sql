-- Foto opcional de cada hito del cronograma. Sin foto, la web usa una de respaldo.
ALTER TABLE "timeline_events" ADD COLUMN "photoUrl" TEXT;

-- Equipo organizador que hasta ahora estaba fijo en el código. Desde esta migración se edita en /admin/cms/equipo.
INSERT INTO "organizer_profiles" ("id", "name", "role", "group", "photoUrl", "linkedinUrl", "order", "updatedAt")
VALUES
  ('renato-gutierrez', 'Renato Gutiérrez', 'Campus Director', 'CAMPUS', '/equipo/renato-gutierrez.webp', 'https://www.linkedin.com/in/renato-gutierrez/', 0, CURRENT_TIMESTAMP),
  ('sheyla-jaramillo', 'Sheyla Jaramillo', 'Directora de Marketing', 'AREA', '/equipo/sheyla-jaramillo.webp', 'https://www.linkedin.com/in/sheyla-jaramillo-castro-15163932a/', 1, CURRENT_TIMESTAMP),
  ('diego-lopez', 'Diego López', 'Director de Partnership', 'AREA', '/equipo/diego-lopez.webp', 'https://www.linkedin.com/in/diegolopezmoreno/', 2, CURRENT_TIMESTAMP),
  ('diego-pinedo', 'Diego Pinedo', 'Director de TI', 'AREA', '/equipo/diego-pinedo.webp', 'https://www.linkedin.com/in/diego-alonso-pinedo-aponte-998ab1351/', 3, CURRENT_TIMESTAMP),
  ('thais-rojas', 'Thaís Rojas', 'Co-directora de Logística y Finanzas', 'AREA', '/equipo/thais-rojas.webp', 'https://www.linkedin.com/in/tha%C3%ADs-rojas-17d29c20/', 4, CURRENT_TIMESTAMP),
  ('russbeltran-warthon', 'Russbeltran Warthon', 'Co-director de Logística y Finanzas', 'AREA', '/equipo/russbeltran-warthon.webp', 'https://www.linkedin.com/in/russbeltran-humberto-warthon-paliza-4195a2389/', 5, CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;
