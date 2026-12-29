import { z } from "zod";

// Consulta al modelo. Recibe la información ya reunida y devuelve la respuesta, o null si no hay una utilizable.

const ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/interactions";
// Cada modelo tiene su propio cupo gratuito: el segundo atiende cuando el primero lo agota o falla.
export const MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"] as const;
const TIMEOUT_MS = 20_000;
// Incluye los tokens de razonamiento, que cuentan dentro del límite.
const MAX_TOKENS = 4000;

const replySchema = z.object({ answer: z.string().trim().min(1), covered: z.boolean() });
export type BotReply = z.infer<typeof replySchema>;
export type Turn = { question: string; answer: string };

const RESPONSE_FORMAT = {
  type: "text",
  mime_type: "application/json",
  schema: {
    type: "object",
    properties: { answer: { type: "string" }, covered: { type: "boolean" } },
    required: ["answer", "covered"],
  },
};

const interactionSchema = z.object({
  status: z.string(),
  steps: z.array(z.object({
    type: z.string(),
    content: z.array(z.object({ type: z.string(), text: z.string().optional() })).optional(),
  })).default([]),
});

export function isAnswerConfigured() {
  return Boolean(process.env.GEMINI_API_KEY);
}

const step = (type: "user_input" | "model_output", text: string) => ({ type, content: [{ type: "text", text }] });

type Query = { system: string; history: Turn[]; question: string };

async function askOne(model: string, { system, history, question }: Query): Promise<BotReply> {
  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY ?? "" },
    body: JSON.stringify({
      model,
      // Google no almacena la conversación para retomarla; el historial se envía en cada consulta.
      store: false,
      system_instruction: system,
      input: [
        ...history.flatMap((turn) => [step("user_input", turn.question), step("model_output", turn.answer)]),
        step("user_input", question),
      ],
      response_format: RESPONSE_FORMAT,
      generation_config: { thinking_level: "low", max_output_tokens: MAX_TOKENS },
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const { status, steps } = interactionSchema.parse(await response.json());
  if (status !== "completed") throw new Error(`estado ${status}`);
  const text = steps
    .filter(({ type }) => type === "model_output")
    .flatMap(({ content }) => content ?? [])
    .map((part) => part.text ?? "")
    .join("");
  return replySchema.parse(JSON.parse(text));
}

export async function askModel(query: Query): Promise<BotReply | null> {
  for (const model of MODELS) {
    try {
      return await askOne(model, query);
    } catch (error) {
      // Los errores de lectura pueden incluir parte de la respuesta: de ellos solo se registra el tipo.
      const reason = error instanceof Error ? (/^(HTTP|estado) /.test(error.message) ? error.message : error.name) : "error";
      console.warn("[BOT_MODEL_ERROR]", model, reason);
    }
  }
  return null;
}
