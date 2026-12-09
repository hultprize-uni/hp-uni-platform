import { NextResponse, type NextRequest } from "next/server";
import { evaluateGoogleUser, type GoogleResult } from "@/lib/auth/google";
import { createClient } from "@/lib/supabase/server";

/** Retorno de Google: canjea el código por una sesión y la descarta si la cuenta no es de la directiva. */
export async function GET(request: NextRequest) {
  const finish = (result: GoogleResult) => {
    const response = NextResponse.redirect(new URL(`/auth/google?result=${result}`, request.url));
    response.headers.set("Cache-Control", "private, no-store, max-age=0");
    return response;
  };

  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  if (!code) return finish(searchParams.get("error") === "access_denied" ? "cancelled" : "failed");

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return finish("failed");
    const { data: { user }, error: identityError } = await supabase.auth.getUser();
    const result = identityError || !user ? "failed" : evaluateGoogleUser(user);
    if (result !== "ok") await supabase.auth.signOut({ scope: "local" });
    return finish(result);
  } catch {
    return finish("failed");
  }
}
