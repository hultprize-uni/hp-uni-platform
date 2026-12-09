import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  MAX_VIEWS_PER_DAY,
  VISITOR_COOKIE,
  VISITOR_COOKIE_MAX_AGE,
  isBot,
  isTrackablePath,
  isVisitorId,
  limaDay,
} from "@/lib/analytics/visits";

// Registro anónimo de visitas a las páginas públicas (ADM-02). Una fila por visitante y día; la cookie propia
// guarda un identificador aleatorio, sin datos personales ni dirección IP.
export const dynamic = "force-dynamic";

const noContent = () => new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });

// Compara contra el encabezado Host: detrás del proxy de Vercel `nextUrl.origin` puede no coincidir con el dominio público.
function sameOrigin(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request) || isBot(request.headers.get("user-agent"))) return noContent();

  let path: unknown;
  try {
    ({ path } = (await request.json()) as { path?: unknown });
  } catch {
    return noContent();
  }
  if (!isTrackablePath(path)) return noContent();

  const existing = request.cookies.get(VISITOR_COOKIE)?.value;
  const visitorId = isVisitorId(existing) ? existing : crypto.randomUUID();

  try {
    // Un visitante cuenta una vez por día; las páginas vistas adicionales solo incrementan `views`.
    await prisma.$executeRaw`
      INSERT INTO "site_visits" ("id", "visitorId", "day", "views")
      VALUES (${crypto.randomUUID()}, ${visitorId}, ${limaDay(new Date())}::date, 1)
      ON CONFLICT ("visitorId", "day")
      DO UPDATE SET "views" = LEAST("site_visits"."views" + 1, ${MAX_VIEWS_PER_DAY})`;
  } catch (error) {
    // Una falla de métricas nunca debe afectar a quien visita el sitio.
    console.error("[TRACK_VISIT_ERROR]", error);
    return noContent();
  }

  const response = noContent();
  if (visitorId !== existing) {
    response.cookies.set(VISITOR_COOKIE, visitorId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      maxAge: VISITOR_COOKIE_MAX_AGE,
      path: "/",
    });
  }
  return response;
}
