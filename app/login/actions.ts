"use server";

import { createClient } from "@/lib/supabase/server";
import { panelForRole, parseRole, type PanelPath } from "@/lib/auth/roles";
import { isUniCode, loginErrorMessage, validateLoginIdentifier } from "@/lib/auth/validation";
import { prisma } from "@/lib/prisma";

type LoginResult = { error: string; path?: never } | { path: PanelPath; error?: never };

// Resuelve un código UNI al correo de una cuenta de panel (ADMIN o JURADO). Un código desconocido devuelve
// null y el llamador responde con el mismo mensaje genérico que una contraseña incorrecta.
async function emailForUniCode(code: string): Promise<string | null> {
  const user = await prisma.user.findFirst({
    where: { universityCode: { equals: code, mode: "insensitive" }, role: { in: ["ADMIN", "JURADO"] } },
    select: { email: true },
  });
  return user?.email ?? null;
}

// El primer argumento acepta el correo o el código UNI.
export async function signIn(identifier: string, password: string): Promise<LoginResult> {
  if (typeof identifier !== "string" || typeof password !== "string")
    return { error: "Revisa el correo o código y la contraseña." };
  const normalizedIdentifier = identifier.trim();
  if (Object.keys(validateLoginIdentifier(normalizedIdentifier, password)).length)
    return { error: "Revisa el correo o código y la contraseña." };
  try {
    let normalizedEmail = normalizedIdentifier;
    if (isUniCode(normalizedIdentifier)) {
      const resolved = await emailForUniCode(normalizedIdentifier);
      if (!resolved) return { error: loginErrorMessage({ status: 400 }) };
      normalizedEmail = resolved;
    }
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword({ email: normalizedEmail, password });
    if (error) return { error: loginErrorMessage(error) };
    const { data: { user }, error: identityError } = await supabase.auth.getUser();
    if (identityError || !user) return { error: "No pudimos verificar tu sesión. Inténtalo de nuevo." };
    const path = panelForRole(parseRole(user.app_metadata.role));
    if (path) return { path };
    await supabase.auth.signOut({ scope: "local" });
    return { error: "Tu cuenta no tiene permiso para acceder a estos paneles." };
  } catch {
    return { error: "No pudimos conectar con el servicio. Revisa tu conexión e inténtalo de nuevo." };
  }
}
