-- Preserve the published semifinal and final when their display moves to the CMS.
INSERT INTO "timeline_events" ("id", "title", "description", "date", "order", "updatedAt")
SELECT stage.id, stage.title, 'Fase final de Hult Prize at UNI.', stage.date, stage.position, CURRENT_TIMESTAMP
FROM (VALUES
  ('programa-2027-01-28', 'Semifinal', TIMESTAMP '2027-01-28 00:00:00', -2),
  ('programa-2027-02-06', 'Final', TIMESTAMP '2027-02-06 00:00:00', -1)
) AS stage(id, title, date, position)
WHERE NOT EXISTS (
  SELECT 1
  FROM "timeline_events" AS existing
  WHERE NOT existing."isBootcamp"
    AND existing."date"::date = stage.date::date
    AND LOWER(TRIM(existing."title")) = LOWER(stage.title)
)
ON CONFLICT ("id") DO NOTHING;
