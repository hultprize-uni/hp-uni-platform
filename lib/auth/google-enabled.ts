import "server-only";
import { getPublicSupabaseConfig } from "@/lib/supabase/config";

/**
 * Indica si el proveedor Google está activado en Supabase. Evita mostrar un botón que fallaría mientras falte la
 * configuración; el botón aparece solo, sin volver a desplegar, alrededor de un minuto después de activarlo.
 */
export async function isGoogleLoginEnabled(): Promise<boolean> {
  try {
    const { url, key } = getPublicSupabaseConfig();
    const response = await fetch(`${url}/auth/v1/settings`, {
      headers: { apikey: key },
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(2000),
    });
    if (!response.ok) return false;
    const settings = (await response.json()) as { external?: { google?: boolean } };
    return settings.external?.google === true;
  } catch {
    return false;
  }
}
