ALTER TABLE "public"."past_winners" ADD COLUMN "linkedinUrl" TEXT;

INSERT INTO "public"."past_winners" ("id", "edition", "place", "teamName", "description", "photoUrl", "linkedinUrl", "order", "updatedAt")
VALUES
  ('uni-2026-winner-1', 2026, 1, 'BiMarket', 'Mercado digital de productos de construcción listos para incorporar a modelos BIM.', '/fotos/ganador-3.webp', 'https://www.linkedin.com/company/bimarketoficial/', 1, CURRENT_TIMESTAMP),
  ('uni-2026-winner-2', 2026, 2, 'NeoPrint', 'Tecnología de impresión sin tinta que ofrece una alternativa al papel térmico con BPA.', '/fotos/ganador-1.webp', 'https://www.linkedin.com/company/neoprint-pe/', 2, CURRENT_TIMESTAMP),
  ('uni-2026-winner-3', 2026, 3, 'SachaGuard', 'Biopesticida que busca reducir los residuos químicos en la agricultura.', '/fotos/ganador-2.webp', 'https://www.linkedin.com/posts/stacycatacoraf_hultprize-uni-ugcPost-7443357905166356480-Dg44/', 3, CURRENT_TIMESTAMP)
ON CONFLICT ("edition", "place") DO UPDATE SET
  "teamName" = EXCLUDED."teamName",
  "description" = EXCLUDED."description",
  "photoUrl" = EXCLUDED."photoUrl",
  "linkedinUrl" = EXCLUDED."linkedinUrl",
  "updatedAt" = EXCLUDED."updatedAt"
WHERE "past_winners"."id" = 'seed-winner-' || EXCLUDED."place"
  AND "past_winners"."description" = 'Descripción de ejemplo.';
