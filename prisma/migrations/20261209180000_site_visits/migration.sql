-- Visitas anonimas a las paginas publicas para el dashboard de /admin (ADM-02).
-- La migracion solo agrega una tabla nueva; no modifica ni elimina datos existentes.

-- CreateTable
CREATE TABLE "site_visits" (
    "id" TEXT NOT NULL,
    "visitorId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "views" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "site_visits_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "site_visits_visitorId_day_key" ON "site_visits"("visitorId", "day");

-- CreateIndex
CREATE INDEX "site_visits_day_idx" ON "site_visits"("day");

-- La tabla solo se lee y escribe desde el servidor con la conexion de Prisma. RLS sin politicas y sin
-- privilegios para anon y authenticated impide cualquier acceso directo desde la API publica.
ALTER TABLE "public"."site_visits" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "public"."site_visits" FROM anon, authenticated;
