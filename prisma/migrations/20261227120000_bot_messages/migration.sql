-- Consultas recibidas por el bot de WhatsApp.
-- La migracion solo agrega una tabla nueva; no modifica ni elimina datos existentes.

-- CreateTable
CREATE TABLE "bot_messages" (
    "id" TEXT NOT NULL,
    "sender" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "answer" TEXT,
    "covered" BOOLEAN,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "bot_messages_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "bot_messages_sender_createdAt_idx" ON "bot_messages"("sender", "createdAt");

-- CreateIndex
CREATE INDEX "bot_messages_createdAt_idx" ON "bot_messages"("createdAt");

-- La tabla solo se lee y escribe desde el servidor con la conexion de Prisma. RLS sin politicas y sin
-- privilegios para anon y authenticated impide cualquier acceso directo desde la API publica.
ALTER TABLE "public"."bot_messages" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "public"."bot_messages" FROM anon, authenticated;
