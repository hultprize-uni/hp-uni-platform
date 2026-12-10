import "server-only";

import { getHomeContent } from "@/lib/queries/public";
import { REGISTRATION_CLOSE_ISO } from "@/lib/site-config";
import {
  resolveRegistrationStatus,
  type RegistrationAccessStatus,
} from "./access";

export async function getRegistrationStatus(): Promise<RegistrationAccessStatus> {
  const envValue = process.env.REGISTRATION_OPEN;

  let cmsRegistrationOpen: boolean | null = null;
  if (!envValue?.trim()) {
    try {
      const home = await getHomeContent();
      cmsRegistrationOpen = home?.registrationOpen ?? null;
    } catch {
      // Si la BD no está disponible o aún no tiene contenido, prevalece el cierre por defecto.
      cmsRegistrationOpen = null;
    }
  }

  return resolveRegistrationStatus({
    envValue,
    cmsRegistrationOpen,
    closeIso: REGISTRATION_CLOSE_ISO,
  });
}
