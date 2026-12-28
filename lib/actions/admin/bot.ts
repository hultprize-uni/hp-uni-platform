"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import type { ActionResult } from "@/lib/actions/types";
import { requireRole } from "@/lib/auth/session";
import { isAnswerConfigured, type BotReply } from "@/lib/bot/answer";
import { connectNumber, describeConnectionError, pinSchema } from "@/lib/bot/connection";
import { askBot } from "@/lib/bot/handle";
import { MAX_KNOWLEDGE_LENGTH, botKnowledgeSchema } from "@/lib/bot/knowledge";
import { MAX_QUESTION_LENGTH } from "@/lib/bot/respond";
import { getWhatsAppConfig } from "@/lib/bot/whatsapp";
import { BOT_KNOWLEDGE_KEY } from "@/lib/cms/keys";
import { prisma } from "@/lib/prisma";

const versionSchema = z.union([z.literal(""), z.iso.datetime()]);

export async function saveBotKnowledgeAction(input: unknown, version: unknown): Promise<ActionResult> {
  await requireRole("ADMIN");
  const parsed = botKnowledgeSchema.safeParse(input);
  const current = versionSchema.safeParse(version);
  if (!parsed.success || !current.success)
    return { success: false, message: `Escribe la información del bot, con un máximo de ${MAX_KNOWLEDGE_LENGTH} caracteres.` };

  const conflict = { success: false, message: "Otra persona actualizó esta información. Copia tus cambios y recarga la página." } as const;
  try {
    if (current.data) {
      const { count } = await prisma.siteContent.updateMany({
        where: { key: BOT_KNOWLEDGE_KEY, updatedAt: new Date(current.data) },
        data: { value: parsed.data },
      });
      if (!count) return conflict;
    } else {
      await prisma.siteContent.create({ data: { key: BOT_KNOWLEDGE_KEY, value: parsed.data } });
    }
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return conflict;
    console.error("[SAVE_BOT_KNOWLEDGE_ERROR]", error instanceof Error ? error.name : "error");
    return { success: false, message: "No se pudo guardar. Inténtalo de nuevo." };
  }
  revalidatePath("/admin/bot");
  return { success: true, message: "Información guardada." };
}

/** Registra el número en la API de Meta. El PIN no se guarda ni se escribe en los registros. */
export async function connectBotNumberAction(pin: unknown): Promise<ActionResult> {
  await requireRole("ADMIN");
  const parsed = pinSchema.safeParse(pin);
  if (!parsed.success) return { success: false, message: "El PIN debe tener 6 dígitos." };
  const config = getWhatsAppConfig();
  const accountId = process.env.WHATSAPP_BUSINESS_ACCOUNT_ID;
  if (!config || !accountId) return { success: false, message: "Faltan las claves de WhatsApp en el servidor." };
  try {
    await connectNumber(config, accountId, parsed.data);
  } catch (error) {
    console.error("[CONNECT_BOT_NUMBER_ERROR]", error instanceof Error ? error.name : "error");
    return { success: false, message: describeConnectionError(error) };
  }
  revalidatePath("/admin/bot");
  return { success: true, message: "Número conectado." };
}

const testSchema = z.object({
  question: z.string().trim().min(1).max(MAX_QUESTION_LENGTH),
  text: botKnowledgeSchema.shape.text,
});

/** Responde con el texto recibido, aunque no esté guardado. No envía mensajes ni registra la consulta. */
export async function testBotAction(input: unknown): Promise<ActionResult<BotReply>> {
  await requireRole("ADMIN");
  const parsed = testSchema.safeParse(input);
  if (!parsed.success) return { success: false, message: "Escribe una consulta y la información del bot." };
  if (!isAnswerConfigured()) return { success: false, message: "Falta configurar ANTHROPIC_API_KEY en el servidor." };
  try {
    const reply = await askBot(parsed.data.question, parsed.data.text);
    return reply ? { success: true, message: "", data: reply } : { success: false, message: "El bot no pudo responder esta consulta." };
  } catch (error) {
    unstable_rethrow(error);
    console.error("[TEST_BOT_ERROR]", error instanceof Error ? error.name : "error");
    return { success: false, message: "No se pudo consultar al bot. Inténtalo de nuevo." };
  }
}
