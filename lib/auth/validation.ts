export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export type FieldErrors = { email?: string; password?: string };

// Código de alumno UNI: 8 dígitos y una letra (ej. 20231234A). Permite ingresar sin escribir el correo (NEC-04).
export const UNI_CODE_LOGIN_PATTERN = /^\d{8}[A-Za-z]$/;
export function isUniCode(value: string): boolean {
  return UNI_CODE_LOGIN_PATTERN.test(value);
}

/** Valida el acceso del jurado, que ingresa con su nombre (JUR-01); también acepta su correo. */
export function validateJuryLogin(identifier: string, password: string): FieldErrors {
  const errors: FieldErrors = {};
  if (!identifier) errors.email = "Ingresa tu nombre.";
  else if (identifier.length > 254) errors.email = "El nombre es demasiado largo.";
  if (!password) errors.password = "Ingresa tu clave de jurado.";
  else if (password.length > 1024) errors.password = "La clave es demasiado larga.";
  return errors;
}

/** Valida el identificador del login (correo o código UNI) y la contraseña. Los errores van en `email`. */
export function validateLoginIdentifier(identifier: string, password: string): FieldErrors {
  if (isUniCode(identifier)) {
    const { password: passwordError } = validateLogin("usuario@example.invalid", password);
    return passwordError ? { password: passwordError } : {};
  }
  const errors = validateLogin(identifier, password);
  if (!identifier) errors.email = "Ingresa tu correo o código UNI.";
  else if (errors.email) errors.email = "Ingresa un correo válido o tu código UNI (ej. 20231234A).";
  return errors;
}

export function validateLogin(email: string, password: string): FieldErrors {
  const errors: FieldErrors = {};
  if (!email) errors.email = "Ingresa tu correo electrónico.";
  else if (email.length > 254 || !EMAIL_PATTERN.test(email))
    errors.email = "Ingresa un correo electrónico válido.";
  if (!password) errors.password = "Ingresa tu contraseña.";
  else if (password.length > 1024) errors.password = "La contraseña es demasiado larga.";
  return errors;
}

export function loginErrorMessage(
  error: { status?: number; name?: string; code?: string },
  mismatch = "Correo o contraseña incorrectos.",
): string {
  if (error.status === 429) return "Demasiados intentos. Espera un momento y vuelve a intentar.";
  if (error.name === "AuthRetryableFetchError" || !error.status || error.status >= 500)
    return "No pudimos conectar con el servicio. Revisa tu conexión e inténtalo de nuevo.";
  return mismatch;
}
