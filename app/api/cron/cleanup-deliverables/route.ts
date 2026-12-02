import { timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";
import { cleanupOrphanedDeliverables } from "@/lib/deliverables/cleanup";
import { DELIVERABLES_BUCKET, removeObjects } from "@/lib/supabase/storage";

// Limpieza programada de objetos huérfanos del bucket de entregables (ver vercel.json).
// Vercel envía `Authorization: Bearer <CRON_SECRET>`; sin secreto configurado la ruta rechaza toda solicitud.
// `?dryRun=1` solo cuenta los huérfanos sin borrar nada.

const MIN_SECRET_LENGTH = 16;

function isAuthorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < MIN_SECRET_LENGTH) return false;
  const given = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export async function GET(request: NextRequest) {
  if (!isAuthorized(request)) return new Response("Unauthorized", { status: 401 });

  try {
    const result = await cleanupOrphanedDeliverables({
      bucket: DELIVERABLES_BUCKET,
      remove: (paths) => removeObjects(DELIVERABLES_BUCKET, paths),
      dryRun: request.nextUrl.searchParams.get("dryRun") === "1",
    });
    console.info("[DELIVERABLES_CLEANUP]", result);
    return Response.json(result);
  } catch (error) {
    console.error("[DELIVERABLES_CLEANUP_ERROR]", error);
    return Response.json({ error: "cleanup_failed" }, { status: 500 });
  }
}
