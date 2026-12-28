import { DEFAULT_HOME_TEXT, REGISTRATION_URL } from "../public-content.ts";
import type { HomeContent } from "../validations/cms-schema.ts";

/** Contenido del Home con los valores predeterminados en los campos que aún no se guardaron. */
export const homeValues = (content: HomeContent | null): HomeContent => ({ ...DEFAULT_HOME_TEXT, ctaHref: REGISTRATION_URL, ...content });

/**
 * Aplica al contenido vigente los campos presentes en el formulario. El interruptor de inscripciones llega como
 * "off" (campo oculto) y, si está activo, también como "on".
 */
export function mergeHomeContent(current: HomeContent | null, form: FormData): Record<string, unknown> {
  const merged: Record<string, unknown> = homeValues(current);
  for (const name of Object.keys(merged)) {
    if (!form.has(name)) continue;
    merged[name] = name === "registrationOpen" ? form.getAll(name).includes("on") : form.get(name);
  }
  return merged;
}
