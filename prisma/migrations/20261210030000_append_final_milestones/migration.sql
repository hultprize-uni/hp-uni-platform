-- Move only the seeded final-stage rows that still have the original order.
WITH pending_final_stages AS (
  SELECT "id", ROW_NUMBER() OVER (ORDER BY "order") AS position
  FROM "timeline_events"
  WHERE ("id", "order") IN (('programa-2027-01-28', -2), ('programa-2027-02-06', -1))
),
last_existing_position AS (
  SELECT GREATEST(COALESCE(MAX("order"), -1), -1) AS position
  FROM "timeline_events"
  WHERE "id" NOT IN (SELECT "id" FROM pending_final_stages)
)
UPDATE "timeline_events" AS event
SET "order" = last_existing_position.position + pending_final_stages.position,
    "updatedAt" = CURRENT_TIMESTAMP
FROM pending_final_stages CROSS JOIN last_existing_position
WHERE event."id" = pending_final_stages."id";
