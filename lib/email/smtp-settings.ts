// Configuración de envío. Con las variables SMTP_* se envía desde el dominio propio, que firma sus correos
// (SPF y DKIM) y cae menos en spam; sin ellas se usa Gmail con una contraseña de aplicación.

type Env = Record<string, string | undefined>;

export function smtpSettings(env: Env) {
  const { SMTP_HOST, SMTP_USER, SMTP_PASSWORD, MAIL_FROM_ADDRESS, GMAIL_USER, GMAIL_APP_PASSWORD } = env;
  if (SMTP_HOST && SMTP_USER && SMTP_PASSWORD && MAIL_FROM_ADDRESS) {
    return {
      from: MAIL_FROM_ADDRESS,
      transport: { host: SMTP_HOST, port: 465, secure: true, auth: { user: SMTP_USER, pass: SMTP_PASSWORD } },
    };
  }
  if (GMAIL_USER && GMAIL_APP_PASSWORD) {
    return {
      from: GMAIL_USER,
      transport: { host: "smtp.gmail.com", port: 465, secure: true, auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD } },
    };
  }
  return null;
}
