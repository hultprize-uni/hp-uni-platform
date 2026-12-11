-- Perfil de matchmaking de las inscripciones individuales (ADR 0003).
-- La migracion solo agrega una tabla nueva; no modifica ni elimina datos existentes.

-- CreateTable
CREATE TABLE "match_profiles" (
    "userId" UUID NOT NULL,
    "lookingForTeam" BOOLEAN NOT NULL DEFAULT true,
    "skill" TEXT,
    "interests" TEXT[],
    "availability" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "match_profiles_pkey" PRIMARY KEY ("userId")
);

-- AddForeignKey
ALTER TABLE "match_profiles" ADD CONSTRAINT "match_profiles_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- La tabla solo se lee y escribe desde el servidor con la conexion de Prisma. RLS sin politicas y sin
-- privilegios para anon y authenticated impide cualquier acceso directo desde la API publica.
ALTER TABLE "public"."match_profiles" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "public"."match_profiles" FROM anon, authenticated;
