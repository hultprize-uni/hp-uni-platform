-- Alianzas de la edición 2027. Un logoUrl vacío muestra el nombre como marcador hasta que se suba el logo desde
-- /admin/aliados. No modifica entidades existentes ni repite una que ya tenga el mismo nombre.
WITH alliances ("id", "name", "logoUrl", "position") AS (
  VALUES
    ('alianza-2027-ais', 'Artificial Intelligence Society', '/logos/alianzas/ais.webp', 1),
    ('alianza-2027-aiche', 'AIChE UNI', '/logos/alianzas/aiche-uni.webp', 2),
    ('alianza-2027-ceigmm', 'CEIGMM UNI', '/logos/alianzas/ceigmm.webp', 3),
    ('alianza-2027-ceiis', 'CEIIS', '', 4),
    ('alianza-2027-ieee-tecsup', 'IEEE Tecsup', '', 5),
    ('alianza-2027-asq', 'ASQ', '', 6),
    ('alianza-2027-unicode', 'UNICODE', '', 7),
    ('alianza-2027-innova', 'Innova', '', 8),
    ('alianza-2027-nucleo', 'Núcleo', '', 9),
    ('alianza-2027-admirenace', 'AdmiRenace', '', 10),
    ('alianza-2027-ccat', 'CCAT', '', 11),
    ('alianza-2027-fia', 'FIA UNI', '', 12),
    ('alianza-2027-fieecs', 'FIEECS UNI', '', 13)
),
last_position AS (
  SELECT COALESCE(MAX("order"), -1) AS position FROM "partners"
)
INSERT INTO "partners" ("id", "name", "logoUrl", "type", "order", "updatedAt")
SELECT alliances."id", alliances."name", alliances."logoUrl", 'ALIADO', last_position.position + alliances."position", CURRENT_TIMESTAMP
FROM alliances CROSS JOIN last_position
WHERE NOT EXISTS (SELECT 1 FROM "partners" WHERE LOWER("partners"."name") = LOWER(alliances."name"))
ON CONFLICT ("id") DO NOTHING;
