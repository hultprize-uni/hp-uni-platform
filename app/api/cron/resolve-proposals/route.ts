import type { NextRequest } from "next/server";
import { isCronRequest } from "@/lib/cron-auth";
import { resolveExpiredProposals } from "@/lib/matchmaking/notify";

// Resolución diaria de las propuestas de equipo vencidas (ver vercel.json). La vista del panel hace lo mismo al
// abrirse; esta tarea cubre los días en que nadie entra.

export async function GET(request: NextRequest) {
  if (!isCronRequest(request)) return new Response("Unauthorized", { status: 401 });

  try {
    const resolved = await resolveExpiredProposals();
    console.info("[MATCH_EXPIRY]", { resolved });
    return Response.json({ resolved });
  } catch (error) {
    console.error("[MATCH_EXPIRY_ERROR]", error instanceof Error ? error.name : "error");
    return Response.json({ error: "resolve_failed" }, { status: 500 });
  }
}
