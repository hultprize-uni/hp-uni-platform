import { CircleAlert, CircleCheck } from "lucide-react";
import { describeConnectionError, getMissingVariables, getNumberStatus, type NumberStatus } from "@/lib/bot/connection";
import { getWhatsAppConfig } from "@/lib/bot/whatsapp";
import { ConnectForm } from "./connect-form";

function Check({ done, children }: { done: boolean; children: React.ReactNode }) {
  const Icon = done ? CircleCheck : CircleAlert;
  return (
    <li className="flex items-start gap-2.5">
      <Icon aria-hidden="true" className={`mt-0.5 size-4 shrink-0 ${done ? "text-brand-cyan" : "text-brand-pink-3"}`} />
      <span className="min-w-0 break-words">
        <span className="sr-only">{done ? "Listo: " : "Pendiente: "}</span>
        {children}
      </span>
    </li>
  );
}

/** Estado de las claves y del número. Consulta a Meta, por lo que se carga aparte del resto de la página. */
export async function BotConnection({ enabled }: { enabled: boolean }) {
  const missing = getMissingVariables();
  const config = getWhatsAppConfig();
  const accountId = process.env.WHATSAPP_BUSINESS_ACCOUNT_ID;
  let number: NumberStatus | null = null;
  let error = "";
  if (config && accountId) {
    try {
      number = await getNumberStatus(config, accountId);
    } catch (cause) {
      console.error("[BOT_CONNECTION_ERROR]", cause instanceof Error ? cause.name : "error");
      error = describeConnectionError(cause);
    }
  }
  const connected = Boolean(number?.registered && number.subscribed);

  return (
    <>
      <ul className="mt-4 space-y-3 text-sm text-white/85">
        <Check done={!missing.length}>
          {missing.length ? <>Faltan variables en Vercel: <span className="text-white">{missing.join(", ")}</span></> : "Claves configuradas"}
        </Check>
        {number && (
          <>
            <Check done={number.verified || number.registered}>
              {number.verified || number.registered ? "Número verificado" : "Falta verificar en Meta el número"}: {number.phone}
              {number.name && ` (${number.name})`}
            </Check>
            <Check done={connected}>{connected ? "Número conectado al bot" : "Falta conectar el número al bot"}</Check>
          </>
        )}
        <Check done={enabled}>{enabled ? "Bot activo" : "Bot en pausa: se activa abajo, en la información del bot"}</Check>
      </ul>
      {error && <p role="alert" className="mt-4 text-sm text-brand-pink-3">{error}</p>}
      {number && !connected && <ConnectForm />}
      {number && connected && (
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer text-white/75">Volver a conectar el número</summary>
          <p className="mt-2 text-white/75">Solo hace falta si Meta aprobó un cambio en el nombre visible o el bot dejó de recibir mensajes.</p>
          <ConnectForm />
        </details>
      )}
    </>
  );
}
