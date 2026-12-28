import { CONTACT_CHANNELS } from "../site-config.ts";
import type { BotReply, Turn } from "./answer.ts";
import type { IncomingMessage } from "./whatsapp.ts";

// Decide qué se responde a cada mensaje. Las dependencias se reciben como parámetro para probar las reglas sin red.

export const HOURLY_LIMIT = 20;
// Protege el presupuesto: al superarse, el bot deja de responder hasta que baje el uso de las últimas 24 horas.
export const DAILY_TOTAL_LIMIT = 500;
export const MAX_QUESTION_LENGTH = 1000;

const contact = CONTACT_CHANNELS.email ? ` Puedes escribirnos a ${CONTACT_CHANNELS.email}.` : "";
export const REPLIES = {
  paused: `Hola, el asistente de Hult Prize at UNI está en pausa por ahora.${contact}`,
  textOnly: "Por ahora solo puedo leer mensajes de texto. ¿Me escribes tu consulta?",
  tooLong: "Tu mensaje es muy largo para mí. ¿Me lo resumes en una consulta más corta?",
  hourlyLimit: `Has enviado muchas consultas seguidas. Podré seguir ayudándote en una hora.${contact}`,
  failed: `No pude responder tu consulta en este momento. Inténtalo de nuevo en unos minutos.${contact}`,
};

export type BotDeps = {
  /** Mensajes del remitente en la última hora y de todos en las últimas 24 horas, incluido el actual. */
  countRecent(): Promise<{ sender: number; total: number }>;
  isEnabled(): Promise<boolean>;
  getHistory(): Promise<Turn[]>;
  ask(question: string, history: Turn[]): Promise<BotReply | null>;
  showTyping(): Promise<void>;
  send(text: string): Promise<void>;
  save(reply: BotReply): Promise<void>;
};

export async function respond(message: IncomingMessage, deps: BotDeps): Promise<void> {
  const recent = await deps.countRecent();
  if (recent.total > DAILY_TOTAL_LIMIT) {
    console.warn("[BOT_DAILY_LIMIT]");
    return;
  }
  // El aviso se envía una sola vez; los mensajes siguientes se ignoran hasta que pase la hora.
  if (recent.sender > HOURLY_LIMIT) {
    if (recent.sender === HOURLY_LIMIT + 1) await deps.send(REPLIES.hourlyLimit);
    return;
  }
  if (!(await deps.isEnabled())) return deps.send(REPLIES.paused);
  if (message.text === null) return deps.send(REPLIES.textOnly);
  if (message.text.length > MAX_QUESTION_LENGTH) return deps.send(REPLIES.tooLong);

  let reply: BotReply | null = null;
  try {
    // El indicador de escritura es accesorio: su falla no impide responder.
    const [history] = await Promise.all([deps.getHistory(), deps.showTyping().catch(() => {})]);
    reply = await deps.ask(message.text, history);
  } catch (error) {
    console.error("[BOT_ASK_ERROR]", error instanceof Error ? error.name : "error");
  }
  if (!reply) return deps.send(REPLIES.failed);
  await deps.send(reply.answer);
  await deps.save(reply);
}
