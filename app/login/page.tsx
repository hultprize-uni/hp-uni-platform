import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { panelForRole } from "@/lib/auth/roles";
import { LoginScreen } from "./login-screen";

export const metadata: Metadata = {
  title: "Iniciar sesión | Hult Prize at UNI",
  robots: { index: false, follow: false },
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const user = await getSessionUser();
  const panel = panelForRole(user?.role ?? null);
  if (panel) redirect(panel);
  const params = await searchParams;
  return (
    <LoginScreen
      unauthorized={params.error === "unauthorized"}
      isApplicant={user?.role === "POSTULANTE"}
      signedIn={Boolean(user)}
    />
  );
}
