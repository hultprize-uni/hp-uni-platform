import "server-only";
import { prisma } from "../prisma.ts";
import { getContactInfo } from "../queries/public.ts";
import { askModel } from "./answer.ts";
import { getBotKnowledge, getSiteUrl, getWebsiteFacts } from "./context.ts";
import { buildSystemPrompt } from "./prompt.ts";
import { MAX_QUESTION_LENGTH, buildReplies, respond } from "./respond.ts";
import { WhatsAppError, hashSender, sendText, showTyping, type IncomingMessage, type WhatsAppConfig } from "./whatsapp.ts";

const HOUR = 60 * 60 * 1000;
const HISTORY_TURNS = 4;
export const RETENTION_DAYS = 30;

const senderOf = ({ from }: IncomingMessage, config: WhatsAppConfig) =>
  hashSender(from.userId ?? from.phone ?? "", config.appSecret);

/** Registra los mensajes y devuelve solo los nuevos: Meta puede entregar el mismo más de una vez. */
export async function claimMessages(messages: IncomingMessage[], config: WhatsAppConfig) {
  const claimed: IncomingMessage[] = [];
  for (const message of messages) {
    const { count } = await prisma.botMessage.createMany({
      data: { id: message.id, sender: senderOf(message, config), question: (message.text ?? "").slice(0, MAX_QUESTION_LENGTH) },
      skipDuplicates: true,
    });
    if (count) claimed.push(message);
  }
  return claimed;
}

export async function askBot(question: string, knowledge: string, history: { question: string; answer: string }[] = []) {
  const system = buildSystemPrompt({ knowledge, websiteFacts: await getWebsiteFacts(), now: new Date() });
  return askModel({ system, history, question });
}

export async function handleMessage(message: IncomingMessage, config: WhatsAppConfig) {
  const sender = senderOf(message, config);
  const since = (ms: number) => ({ gte: new Date(Date.now() - ms) });
  try {
    const [{ knowledge }, { email }] = await Promise.all([getBotKnowledge(), getContactInfo()]);
    await respond(message, {
      replies: buildReplies(email, `${getSiteUrl()}/privacidad`),
      async countRecent() {
        const [own, total] = await Promise.all([
          prisma.botMessage.count({ where: { sender, createdAt: since(HOUR) } }),
          prisma.botMessage.count({ where: { createdAt: since(24 * HOUR) } }),
        ]);
        return { sender: own, total };
      },
      isEnabled: async () => knowledge.enabled,
      async getHistory() {
        const rows = await prisma.botMessage.findMany({
          where: { sender, answer: { not: null }, createdAt: since(24 * HOUR) },
          orderBy: { createdAt: "desc" },
          take: HISTORY_TURNS,
          select: { question: true, answer: true },
        });
        return rows.reverse().map((row) => ({ question: row.question, answer: row.answer ?? "" }));
      },
      ask: (question, history) => askBot(question, knowledge.text, history),
      showTyping: () => showTyping(config, message.id),
      send: (text) => sendText(config, message.from, text),
      async save(reply) {
        await prisma.botMessage.update({ where: { id: message.id }, data: reply });
      },
    });
  } catch (error) {
    // Los errores de Prisma pueden incluir el texto de la consulta: de ellos solo se registra el tipo.
    console.error("[BOT_ERROR]", error instanceof WhatsAppError ? error.message : error instanceof Error ? error.name : "error");
  }
}

/** Consultas recientes que la información disponible no permitió responder. */
export function listUnansweredQuestions() {
  return prisma.botMessage.findMany({
    where: { covered: false },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: { id: true, question: true, createdAt: true },
  });
}

export async function deleteOldMessages() {
  const { count } = await prisma.botMessage.deleteMany({
    where: { createdAt: { lt: new Date(Date.now() - RETENTION_DAYS * 24 * HOUR) } },
  });
  return count;
}
