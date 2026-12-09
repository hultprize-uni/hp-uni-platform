// Reglas puras del acceso con Google: sin acceso a datos para poder probarlas con facilidad.

export const GOOGLE_DOMAIN = "uni.pe";
/** Canal por el que la ventana de Google avisa el resultado a la pantalla de acceso. */
export const GOOGLE_CHANNEL = "hp-google-auth";

const ERRORS = {
  domain: `Solo se permiten cuentas @${GOOGLE_DOMAIN}.`,
  unauthorized: "Esa cuenta no tiene permiso para acceder al panel administrativo.",
  cancelled: "Se canceló el acceso con Google.",
  failed: "No pudimos completar el acceso con Google. Inténtalo de nuevo.",
};

export type GoogleError = keyof typeof ERRORS;
export type GoogleResult = "ok" | GoogleError;

export function parseGoogleResult(value: unknown): GoogleResult {
  if (value === "ok") return "ok";
  return typeof value === "string" && Object.hasOwn(ERRORS, value) ? (value as GoogleError) : "failed";
}

export const googleErrorMessage = (error: GoogleError): string => ERRORS[error];

export function isInstitutionalEmail(email: unknown): boolean {
  if (typeof email !== "string") return false;
  const [name, domain, ...rest] = email.trim().toLowerCase().split("@");
  return Boolean(name) && domain === GOOGLE_DOMAIN && rest.length === 0;
}

/**
 * Decide si una identidad ya validada por Supabase puede entrar con Google: solo la directiva (rol ADMIN en
 * app_metadata) con correo institucional. El parámetro `hd` enviado a Google es una ayuda visual, no un control.
 */
export function evaluateGoogleUser(user: { email?: string | null; app_metadata?: Record<string, unknown> }): GoogleResult {
  if (!isInstitutionalEmail(user.email)) return "domain";
  return user.app_metadata?.role === "ADMIN" ? "ok" : "unauthorized";
}
