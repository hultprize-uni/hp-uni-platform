-- Propuestas de equipo e invitaciones por correo (ADR 0003, fase 2).
-- La migracion solo agrega tipos y tablas nuevas; no modifica ni elimina datos existentes.

-- CreateEnum
CREATE TYPE "MatchOrigin" AS ENUM ('SUGERIDA', 'ACORDADA');

-- CreateEnum
CREATE TYPE "MatchProposalStatus" AS ENUM ('ENVIADA', 'CONFORMADA', 'CERRADA');

-- CreateEnum
CREATE TYPE "MatchResponse" AS ENUM ('PENDIENTE', 'ACEPTADA', 'RECHAZADA');

-- CreateTable
CREATE TABLE "match_proposals" (
    "id" TEXT NOT NULL,
    "teamName" TEXT NOT NULL,
    "origin" "MatchOrigin" NOT NULL,
    "status" "MatchProposalStatus" NOT NULL DEFAULT 'ENVIADA',
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "resultTeamId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "match_proposals_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "match_invitations" (
    "id" TEXT NOT NULL,
    "proposalId" TEXT NOT NULL,
    "userId" UUID NOT NULL,
    "isLeader" BOOLEAN NOT NULL DEFAULT false,
    "tokenHash" TEXT NOT NULL,
    "response" "MatchResponse" NOT NULL DEFAULT 'PENDIENTE',
    "respondedAt" TIMESTAMP(3),
    "sentAt" TIMESTAMP(3),

    CONSTRAINT "match_invitations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "match_proposals_status_idx" ON "match_proposals"("status");

-- CreateIndex
CREATE UNIQUE INDEX "match_invitations_tokenHash_key" ON "match_invitations"("tokenHash");

-- CreateIndex
CREATE INDEX "match_invitations_userId_idx" ON "match_invitations"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "match_invitations_proposalId_userId_key" ON "match_invitations"("proposalId", "userId");

-- AddForeignKey
ALTER TABLE "match_invitations" ADD CONSTRAINT "match_invitations_proposalId_fkey" FOREIGN KEY ("proposalId") REFERENCES "match_proposals"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "match_invitations" ADD CONSTRAINT "match_invitations_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Las tablas solo se leen y escriben desde el servidor con la conexion de Prisma. RLS sin politicas y sin
-- privilegios para anon y authenticated impide cualquier acceso directo desde la API publica.
ALTER TABLE "public"."match_proposals" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "public"."match_proposals" FROM anon, authenticated;
ALTER TABLE "public"."match_invitations" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "public"."match_invitations" FROM anon, authenticated;
