import { after, type NextRequest } from "next/server";
import { claimMessages, handleMessage } from "@/lib/bot/handle";
import { getWhatsAppConfig, isSignedByMeta, parseWebhook, safeEqual } from "@/lib/bot/whatsapp";

// Webhook del bot de WhatsApp. Meta exige una respuesta rápida y reintenta si no recibe 200, por lo que la consulta
// se registra antes de confirmar y se responde después con `after`.
export const maxDuration = 60;

const notConfigured = () => new Response("Not configured", { status: 503 });

/** Verificación inicial: Meta espera recibir de vuelta el valor de `hub.challenge`. */
export async function GET(request: NextRequest) {
  const config = getWhatsAppConfig();
  if (!config) return notConfigured();
  const params = request.nextUrl.searchParams;
  if (params.get("hub.mode") !== "subscribe" || !safeEqual(params.get("hub.verify_token") ?? "", config.verifyToken))
    return new Response("Forbidden", { status: 403 });
  return new Response(params.get("hub.challenge") ?? "", { headers: { "Content-Type": "text/plain" } });
}

export async function POST(request: NextRequest) {
  const config = getWhatsAppConfig();
  if (!config) return notConfigured();

  const rawBody = await request.text();
  if (!isSignedByMeta(rawBody, request.headers.get("x-hub-signature-256"), config.appSecret))
    return new Response("Unauthorized", { status: 401 });

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return new Response("Bad request", { status: 400 });
  }

  try {
    const messages = await claimMessages(parseWebhook(payload, config.phoneNumberId), config);
    if (messages.length) after(() => Promise.all(messages.map((message) => handleMessage(message, config))));
  } catch (error) {
    // Sin registro no hay control de duplicados: se responde 500 para que Meta reintente.
    console.error("[BOT_WEBHOOK_ERROR]", error instanceof Error ? error.name : "error");
    return new Response("Error", { status: 500 });
  }
  return new Response("OK");
}
