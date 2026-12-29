"use server";

import { createClient } from "@/lib/supabase/server";
import { panelForRole, parseRole, type PanelPath } from "@/lib/auth/roles";
import { EMAIL_PATTERN, isUniCode, loginErrorMessage, validateJuryLogin, validateLoginIdentifier } from "@/lib/auth/validation";
import { findByAccessName } from "@/lib/jurado/access-name";
import { prisma } from "@/lib/prisma";

const CONNECTION_ERROR = "No pudimos conectar con el servicio. Revisa tu conexión e inténtalo de nuevo.";
const JURY_MISMATCH = "El nombre o la clave no coinciden. Revísalos en el correo de tu invitación.";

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

async function openSession(email: string, password: string, mismatch?: string): Promise<LoginResult> {
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: loginErrorMessage(error, mismatch) };
  const { data: { user }, error: identityError } = await supabase.auth.getUser();
  if (identityError || !user) return { error: "No pudimos verificar tu sesión. Inténtalo de nuevo." };
  const path = panelForRole(parseRole(user.app_metadata.role));
  if (path) return { path };
  await supabase.auth.signOut({ scope: "local" });
  return { error: "Tu cuenta no tiene permiso para acceder a estos paneles." };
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
    return await openSession(normalizedEmail, password);
  } catch {
    return { error: CONNECTION_ERROR };
  }
}

/**
 * Acceso del jurado con su nombre y su clave (JUR-01); también acepta el correo. Un nombre desconocido
 * responde igual que una clave incorrecta, para no revelar quién es parte del jurado.
 */
export async function signInJury(name: string, password: string): Promise<LoginResult> {
  if (typeof name !== "string" || typeof password !== "string") return { error: JURY_MISMATCH };
  const identifier = name.trim();
  if (Object.keys(validateJuryLogin(identifier, password)).length) return { error: JURY_MISMATCH };
  try {
    if (EMAIL_PATTERN.test(identifier)) return await openSession(identifier, password, JURY_MISMATCH);
    const judges = await prisma.user.findMany({ where: { role: "JURADO" }, select: { name: true, email: true } });
    let result: LoginResult = { error: JURY_MISMATCH };
    for (const judge of findByAccessName(identifier, judges)) {
      result = await openSession(judge.email, password, JURY_MISMATCH);
      if (result.path) break;
    }
    return result;
  } catch {
    return { error: CONNECTION_ERROR };
  }
}
