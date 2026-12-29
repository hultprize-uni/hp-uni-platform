import type { NextRequest } from "next/server";
import { deleteOldMessages } from "@/lib/bot/handle";
import { isCronRequest } from "@/lib/cron-auth";

// Eliminación diaria de las consultas del bot con más de 30 días (ver vercel.json y la política de privacidad).

export async function GET(request: NextRequest) {
  if (!isCronRequest(request)) return new Response("Unauthorized", { status: 401 });

  try {
    const deleted = await deleteOldMessages();
    console.info("[BOT_CLEANUP]", { deleted });
    return Response.json({ deleted });
  } catch (error) {
    console.error("[BOT_CLEANUP_ERROR]", error instanceof Error ? error.name : "error");
    return Response.json({ error: "cleanup_failed" }, { status: 500 });
  }
}
