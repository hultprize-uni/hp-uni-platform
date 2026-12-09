"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { loginPathFor, parseRole } from "@/lib/auth/roles";

export async function signOut(): Promise<{ error: string }> {
  // Cada rol vuelve a su propia pantalla de acceso; el rol se lee antes de cerrar la sesión.
  let destination = "/login";
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    const role = parseRole(user?.app_metadata.role);
    if (role) destination = loginPathFor(role);
    const { error } = await supabase.auth.signOut({ scope: "local" });
    if (error) return { error: "No pudimos cerrar la sesión. Inténtalo de nuevo." };
  } catch {
    return { error: "No pudimos conectar para cerrar la sesión. Inténtalo de nuevo." };
  }
  revalidatePath("/", "layout");
  redirect(destination);
}
