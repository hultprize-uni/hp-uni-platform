import type { NextRequest } from "next/server";
import { isAuthorizedCron } from "@/lib/auth/cron";
import { cleanupOrphanedDeliverables } from "@/lib/deliverables/cleanup";
import { DELIVERABLES_BUCKET, removeObjects } from "@/lib/supabase/storage";

// Limpieza programada de objetos huérfanos del bucket de entregables (ver vercel.json).
// Vercel envía `Authorization: Bearer <CRON_SECRET>`; sin secreto configurado la ruta rechaza toda solicitud.
// `?dryRun=1` solo cuenta los huérfanos sin borrar nada.

export async function GET(request: NextRequest) {
  if (!isAuthorizedCron(request)) return new Response("Unauthorized", { status: 401 });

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
