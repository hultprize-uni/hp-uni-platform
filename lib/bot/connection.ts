import { z } from "zod";
import { WhatsAppError, graph, type WhatsAppConfig } from "./whatsapp.ts";

// Conexión del número con la API de WhatsApp. Meta no permite registrarlo desde su panel, solo mediante la API; esta
// parte lo hace desde /admin/bot para no requerir comandos.

const REQUIRED = [
  "WHATSAPP_ACCESS_TOKEN",
  "WHATSAPP_PHONE_NUMBER_ID",
  "WHATSAPP_BUSINESS_ACCOUNT_ID",
  "WHATSAPP_APP_SECRET",
  "WHATSAPP_VERIFY_TOKEN",
  "ANTHROPIC_API_KEY",
  "CRON_SECRET",
] as const;

/** Nombres de las variables sin definir. Nunca devuelve valores. */
export const getMissingVariables = (env: Record<string, string | undefined> = process.env) =>
  REQUIRED.filter((name) => !env[name]);

export const pinSchema = z.string().regex(/^\d{6}$/);

const numberSchema = z.object({
  display_phone_number: z.string(),
  verified_name: z.string().optional(),
  code_verification_status: z.string().optional(),
  status: z.string().optional(),
});
const subscriptionsSchema = z.object({ data: z.array(z.unknown()) });

export type NumberStatus = { phone: string; name: string; verified: boolean; registered: boolean; subscribed: boolean };

export async function getNumberStatus(config: WhatsAppConfig, accountId: string): Promise<NumberStatus> {
  const [number, subscriptions] = await Promise.all([
    graph(config, `${config.phoneNumberId}?fields=display_phone_number,verified_name,code_verification_status,status`),
    graph(config, `${accountId}/subscribed_apps`),
  ]);
  const data = numberSchema.parse(number);
  return {
    phone: data.display_phone_number,
    name: data.verified_name ?? "",
    verified: data.code_verification_status === "VERIFIED",
    registered: data.status === "CONNECTED",
    subscribed: subscriptionsSchema.parse(subscriptions).data.length > 0,
  };
}

/**
 * Suscribe la cuenta a los mensajes y registra el número. Ambas operaciones pueden repetirse. La suscripción va primero:
 * si faltan permisos, falla antes de gastar uno de los 10 registros que Meta admite cada 72 horas.
 */
export async function connectNumber(config: WhatsAppConfig, accountId: string, pin: string) {
  await graph(config, `${accountId}/subscribed_apps`, {});
  await graph(config, `${config.phoneNumberId}/register`, { messaging_product: "whatsapp", pin });
}

const MESSAGES: Record<number, string> = {
  10: "El token no tiene los permisos de WhatsApp necesarios.",
  100: "Meta no reconoce el identificador del número o de la cuenta, o el token no tiene acceso a ellos.",
  190: "El token de WhatsApp venció o no es válido.",
  200: "El token no tiene los permisos de WhatsApp necesarios.",
  133005: "El PIN no coincide con el que ya tiene el número.",
  133006: "Primero verifica el número en Meta con el código que llega al chip.",
  133016: "Se alcanzó el máximo de registros que permite Meta. Espera 72 horas antes de volver a intentarlo.",
};

export function describeConnectionError(error: unknown) {
  const code = error instanceof WhatsAppError ? error.code : undefined;
  return (code && MESSAGES[code]) || `No se pudo consultar a Meta${code ? ` (código ${code})` : ""}. Inténtalo de nuevo.`;
}
