-- Seccion Nosotros: equipo organizador (RF-17) y ganadores de ediciones pasadas (RF-18).
-- El contenido es publico y lo administra el rol ADMIN; las politicas siguen el patron de partners.

-- CreateEnum
CREATE TYPE "OrganizerGroup" AS ENUM ('CAMPUS', 'AREA');

-- CreateTable
CREATE TABLE "organizer_profiles" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "group" "OrganizerGroup" NOT NULL,
    "photoUrl" TEXT,
    "linkedinUrl" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "organizer_profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "past_winners" (
    "id" TEXT NOT NULL,
    "edition" INTEGER NOT NULL,
    "place" INTEGER NOT NULL,
    "teamName" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "photoUrl" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "past_winners_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "past_winner_members" (
    "id" TEXT NOT NULL,
    "winnerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "photoUrl" TEXT,
    "linkedinUrl" TEXT,
    "order" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "past_winner_members_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "past_winners_edition_place_key" ON "past_winners"("edition", "place");

-- CreateIndex
CREATE INDEX "past_winner_members_winnerId_idx" ON "past_winner_members"("winnerId");

-- AddForeignKey
ALTER TABLE "past_winner_members" ADD CONSTRAINT "past_winner_members_winnerId_fkey" FOREIGN KEY ("winnerId") REFERENCES "past_winners"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ------------------------------------------
-- RLS: lectura publica, escritura solo para ADMIN
-- ------------------------------------------
ALTER TABLE "public"."organizer_profiles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."past_winners" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."past_winner_members" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "organizer_profiles_public_select" ON "public"."organizer_profiles"
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "organizer_profiles_admin_all" ON "public"."organizer_profiles"
  FOR ALL TO authenticated
  USING (private.current_app_role() = 'ADMIN')
  WITH CHECK (private.current_app_role() = 'ADMIN');

CREATE POLICY "past_winners_public_select" ON "public"."past_winners"
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "past_winners_admin_all" ON "public"."past_winners"
  FOR ALL TO authenticated
  USING (private.current_app_role() = 'ADMIN')
  WITH CHECK (private.current_app_role() = 'ADMIN');

CREATE POLICY "past_winner_members_public_select" ON "public"."past_winner_members"
  FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "past_winner_members_admin_all" ON "public"."past_winner_members"
  FOR ALL TO authenticated
  USING (private.current_app_role() = 'ADMIN')
  WITH CHECK (private.current_app_role() = 'ADMIN');

-- ------------------------------------------
-- Grants de la Data API (sin TRUNCATE, REFERENCES ni TRIGGER)
-- ------------------------------------------
GRANT SELECT ON "public"."organizer_profiles", "public"."past_winners", "public"."past_winner_members" TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON "public"."organizer_profiles", "public"."past_winners", "public"."past_winner_members" TO authenticated;
