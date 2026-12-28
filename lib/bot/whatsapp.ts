import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

// Contrato con la API de WhatsApp (Cloud API de Meta): verificación de firma, lectura del webhook y envío.

const GRAPH_URL = "https://graph.facebook.com/v27.0";
const MAX_BODY_LENGTH = 4096;

export type WhatsAppConfig = { accessToken: string; phoneNumberId: string; appSecret: string; verifyToken: string };

/** Devuelve null si falta alguna variable: en ese caso el webhook rechaza toda solicitud. */
export function getWhatsAppConfig(): WhatsAppConfig | null {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const appSecret = process.env.WHATSAPP_APP_SECRET;
  const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN;
  return accessToken && phoneNumberId && appSecret && verifyToken
    ? { accessToken, phoneNumberId, appSecret, verifyToken }
    : null;
}

export function safeEqual(given: string, expected: string) {
  const a = Buffer.from(given);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** La firma se calcula sobre el cuerpo sin procesar, antes de interpretarlo como JSON. */
export function isSignedByMeta(rawBody: string, signature: string | null, appSecret: string) {
  return safeEqual(signature ?? "", "sha256=" + createHmac("sha256", appSecret).update(rawBody).digest("hex"));
}

/** Identifica a un remitente sin guardar su número. */
export function hashSender(sender: string, appSecret: string) {
  return createHmac("sha256", appSecret).update("sender:" + sender).digest("hex");
}

// `phone` falta cuando la persona usa un nombre de usuario de WhatsApp; en ese caso se responde a `userId`.
export type Recipient = { phone?: string; userId?: string };
export type IncomingMessage = { id: string; from: Recipient; text: string | null };

const messageSchema = z.object({
  id: z.string().min(1),
  from: z.string().optional(),
  from_user_id: z.string().optional(),
  type: z.string(),
  text: z.object({ body: z.string() }).optional(),
});
const payloadSchema = z.object({
  object: z.literal("whatsapp_business_account"),
  entry: z.array(z.object({
    changes: z.array(z.object({
      field: z.string(),
      value: z.object({
        metadata: z.object({ phone_number_id: z.string() }).optional(),
        messages: z.array(z.unknown()).optional(),
      }),
    })),
  })),
});
// Contenidos que la persona espera que se atiendan. Las reacciones y los avisos del sistema se ignoran.
const UNSUPPORTED_TYPES = ["audio", "image", "video", "document", "sticker", "location", "contacts"];

/** Extrae los mensajes dirigidos al número configurado. `text` es null si el contenido no es texto. */
export function parseWebhook(payload: unknown, phoneNumberId: string): IncomingMessage[] {
  const parsed = payloadSchema.safeParse(payload);
  if (!parsed.success) return [];
  return parsed.data.entry
    .flatMap((entry) => entry.changes)
    .filter(({ field, value }) => field === "messages" && value.metadata?.phone_number_id === phoneNumberId)
    .flatMap(({ value }) => value.messages ?? [])
    .flatMap((raw) => {
      const message = messageSchema.safeParse(raw);
      if (!message.success) return [];
      const { id, from: phone, from_user_id: userId, type, text } = message.data;
      if (!phone && !userId) return [];
      const body = type === "text" ? text?.body.trim() : null;
      if (!body && !UNSUPPORTED_TYPES.includes(type)) return [];
      return [{ id, from: { phone, userId }, text: body || null }];
    });
}

async function post(config: WhatsAppConfig, body: object) {
  const response = await fetch(`${GRAPH_URL}/${config.phoneNumberId}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${config.accessToken}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", ...body }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) {
    const error = (await response.json().catch(() => null)) as { error?: { code?: number } } | null;
    // Solo el código: el mensaje de Meta puede incluir el número del destinatario.
    throw new Error(`WhatsApp HTTP ${response.status}, código ${error?.error?.code ?? "desconocido"}`);
  }
}

export function sendText(config: WhatsAppConfig, { phone, userId }: Recipient, body: string) {
  return post(config, {
    recipient_type: "individual",
    ...(phone ? { to: "+" + phone } : { recipient: userId }),
    type: "text",
    text: { body: body.slice(0, MAX_BODY_LENGTH) },
  });
}

/** Marca el mensaje como leído y muestra el indicador de escritura. */
export function showTyping(config: WhatsAppConfig, messageId: string) {
  return post(config, { status: "read", message_id: messageId, typing_indicator: { type: "text" } });
}
