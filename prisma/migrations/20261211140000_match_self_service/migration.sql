-- Equipos armados por los propios participantes y personas que completan un equipo (ADR 0003, fase 3).
-- La migracion solo agrega una columna opcional y una tabla nueva; no modifica ni elimina datos existentes.

-- AlterTable
ALTER TABLE "match_proposals" ADD COLUMN "targetTeamId" TEXT;

-- CreateTable
CREATE TABLE "match_start_links" (
    "userId" UUID NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "sentAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "match_start_links_pkey" PRIMARY KEY ("userId")
);

-- CreateIndex
CREATE UNIQUE INDEX "match_start_links_tokenHash_key" ON "match_start_links"("tokenHash");

-- AddForeignKey
ALTER TABLE "match_start_links" ADD CONSTRAINT "match_start_links_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- La tabla solo se lee y escribe desde el servidor con la conexion de Prisma. RLS sin politicas y sin
-- privilegios para anon y authenticated impide cualquier acceso directo desde la API publica.
ALTER TABLE "public"."match_start_links" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "public"."match_start_links" FROM anon, authenticated;
