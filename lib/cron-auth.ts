import { timingSafeEqual } from "node:crypto";

// Autorización de las tareas programadas de vercel.json. Vercel envía `Authorization: Bearer <CRON_SECRET>`;
// sin secreto configurado se rechaza toda solicitud.

const MIN_SECRET_LENGTH = 16;

export function isCronRequest(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < MIN_SECRET_LENGTH) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
