// Regla pura para determinar si /registro acepta nuevas inscripciones (Issue #31).
// Prioridad:
// 1. Variable de entorno REGISTRATION_OPEN (si está definida como "true"/"1" o "false"/"0").
// 2. Bandera registrationOpen del CMS (SiteContent["home"]).
// 3. Por defecto cerrado (false) hasta que la organización abra explícitamente la convocatoria.
// 4. Si está abierto pero NEXT_PUBLIC_REGISTRATION_CLOSE_ISO ya venció, se cierra automáticamente.

export type RegistrationCloseReason =
  | "DISABLED_BY_ENV"
  | "CLOSED_IN_CMS"
  | "NOT_OPENED_YET"
  | "DEADLINE_PASSED";

export type RegistrationAccessStatus =
  | { open: true; reason: null; message: null }
  | { open: false; reason: RegistrationCloseReason; message: string };

export type ResolveRegistrationInput = {
  envValue?: string | null;
  cmsRegistrationOpen?: boolean | null;
  closeIso?: string | null;
  now?: Date;
};

const CLOSED_MESSAGES: Record<RegistrationCloseReason, string> = {
  DISABLED_BY_ENV:
    "Las inscripciones se encuentran cerradas temporalmente. Mantente atento a nuestros canales oficiales.",
  CLOSED_IN_CMS:
    "Las inscripciones para esta edición aún no están habilitadas. Anunciaremos la apertura próximamente.",
  NOT_OPENED_YET:
    "Las inscripciones todavía no están abiertas. Pronto publicaremos la fecha oficial de convocatoria.",
  DEADLINE_PASSED:
    "El plazo de inscripciones para esta convocatoria ha finalizado.",
};

function parseBooleanEnv(value?: string | null): boolean | null {
  const normalized = value?.trim().toLowerCase();
  if (!normalized) return null;
  if (normalized === "true" || normalized === "1" || normalized === "yes") return true;
  if (normalized === "false" || normalized === "0" || normalized === "no") return false;
  return null;
}

export function resolveRegistrationStatus(
  input: ResolveRegistrationInput = {}
): RegistrationAccessStatus {
  const envFlag = parseBooleanEnv(input.envValue);

  if (envFlag === false) {
    return {
      open: false,
      reason: "DISABLED_BY_ENV",
      message: CLOSED_MESSAGES.DISABLED_BY_ENV,
    };
  }

  if (envFlag === null) {
    if (input.cmsRegistrationOpen === false) {
      return {
        open: false,
        reason: "CLOSED_IN_CMS",
        message: CLOSED_MESSAGES.CLOSED_IN_CMS,
      };
    }
    if (input.cmsRegistrationOpen !== true) {
      return {
        open: false,
        reason: "NOT_OPENED_YET",
        message: CLOSED_MESSAGES.NOT_OPENED_YET,
      };
    }
  }

  const closeIso = input.closeIso?.trim();
  if (closeIso) {
    const closeTimestamp = Date.parse(closeIso);
    const nowTimestamp = (input.now ?? new Date()).getTime();
    if (!Number.isNaN(closeTimestamp) && nowTimestamp >= closeTimestamp) {
      return {
        open: false,
        reason: "DEADLINE_PASSED",
        message: CLOSED_MESSAGES.DEADLINE_PASSED,
      };
    }
  }

  return { open: true, reason: null, message: null };
}
