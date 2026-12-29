import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getPublicSupabaseConfig } from "./config.ts";

// Cliente de Storage solo para el servidor (service_role). El bucket debe ser PRIVADO:
// los archivos se leen con URLs firmadas de corta duración, nunca con URLs públicas.
export const DELIVERABLES_BUCKET = process.env.DELIVERABLES_BUCKET || "deliverables";
const SIGNED_URL_SECONDS = 60 * 10;

function storageClient() {
  const { url } = getPublicSupabaseConfig();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("Falta configuración de servidor para Storage.");
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  }).storage;
}

// URL firmada de subida (válida 2 horas) para que el navegador envíe el archivo directo a Storage.
// El token solo permite escribir esa ruta y no sobrescribe un objeto existente (upsert desactivado).
export async function createUploadTarget(bucket: string, path: string): Promise<{ path: string; token: string }> {
  const { data, error } = await storageClient().from(bucket).createSignedUploadUrl(path, { upsert: false });
  if (error || !data) throw new Error("No se pudo preparar la subida a Storage.");
  return { path: data.path, token: data.token };
}

// Descarga el objeto para verificarlo en el servidor; null si no existe.
export async function downloadObject(bucket: string, path: string): Promise<Blob | null> {
  const { data, error } = await storageClient().from(bucket).download(path);
  return error || !data ? null : data;
}

// Borrado de mejor esfuerzo: un objeto huérfano no debe romper la operación del usuario.
export async function removeObject(bucket: string, path: string): Promise<boolean> {
  const { error } = await storageClient().from(bucket).remove([path]);
  if (error) console.error("[STORAGE_REMOVE_ERROR]", { bucket, path });
  return !error;
}

// Borrado por lotes para la limpieza programada; devuelve false si Storage rechaza el lote.
export async function removeObjects(bucket: string, paths: string[]): Promise<boolean> {
  if (paths.length === 0) return true;
  const { error } = await storageClient().from(bucket).remove(paths);
  if (error) console.error("[STORAGE_REMOVE_BATCH_ERROR]", { bucket, count: paths.length });
  return !error;
}

export async function signedUrl(bucket: string, path: string): Promise<string | null> {
  const { data, error } = await storageClient().from(bucket).createSignedUrl(path, SIGNED_URL_SECONDS);
  return error ? null : data.signedUrl;
}
