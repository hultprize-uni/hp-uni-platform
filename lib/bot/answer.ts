import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";

// Consulta al modelo. Recibe la información ya reunida y devuelve la respuesta, o null si no hay una utilizable.

const MODEL = "claude-haiku-5-5";
// Incluye los tokens de razonamiento, que cuentan dentro del límite.
const MAX_TOKENS = 4000;

const replySchema = z.object({ answer: z.string(), covered: z.boolean() });
export type BotReply = z.infer<typeof replySchema>;
export type Turn = { question: string; answer: string };

export function isAnswerConfigured() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

export async function askModel(
  { system, history, question }: { system: string; history: Turn[]; question: string },
  client = new Anthropic({ timeout: 20_000, maxRetries: 1 }),
): Promise<BotReply | null> {
  const response = await client.messages.parse({
    model: MODEL,
    max_tokens: MAX_TOKENS,
    // Las instrucciones son idénticas entre consultas del mismo día: la caché reduce su costo.
    system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
    messages: [
      ...history.flatMap((turn) => [
        { role: "user" as const, content: turn.question },
        { role: "assistant" as const, content: turn.answer },
      ]),
      { role: "user", content: question },
    ],
    output_config: { effort: "medium", format: zodOutputFormat(replySchema) },
  });
  if (response.stop_reason !== "end_turn") {
    console.warn("[BOT_NO_ANSWER]", response.stop_reason);
    return null;
  }
  const reply = response.parsed_output;
  return reply?.answer.trim() ? { ...reply, answer: reply.answer.trim() } : null;
}
