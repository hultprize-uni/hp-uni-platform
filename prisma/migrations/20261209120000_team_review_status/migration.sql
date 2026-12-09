-- Estado de revision de la postulacion (aceptar, rechazar y reaceptar desde /admin).
-- Los equipos existentes quedan en PENDIENTE; la migracion no elimina ni modifica otros datos.

-- CreateEnum
CREATE TYPE "TeamStatus" AS ENUM ('PENDIENTE', 'ACEPTADA', 'RECHAZADA');

-- AlterTable
ALTER TABLE "teams"
  ADD COLUMN "status" "TeamStatus" NOT NULL DEFAULT 'PENDIENTE',
  ADD COLUMN "statusUpdatedAt" TIMESTAMP(3),
  ADD COLUMN "credentialsSentAt" TIMESTAMP(3),
  ADD COLUMN "projectDescription" TEXT;

-- CreateIndex
CREATE INDEX "teams_status_idx" ON "teams"("status");
