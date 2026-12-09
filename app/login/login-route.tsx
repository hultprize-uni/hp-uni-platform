import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth/session";
import { panelForRole } from "@/lib/auth/roles";
import { parseGoogleResult } from "@/lib/auth/google";
import { isGoogleLoginEnabled } from "@/lib/auth/google-enabled";
import { LoginScreen } from "./login-screen";
import { LOGIN_VARIANTS, type LoginVariant } from "./variants";

export type LoginSearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

/** Parte de servidor común a las tres pantallas de acceso. */
export async function LoginRoute({ variant, searchParams }: { variant: LoginVariant; searchParams: LoginSearchParams }) {
  const user = await getSessionUser();
  const panel = panelForRole(user?.role ?? null);
  if (panel) redirect(panel);
  const [params, googleEnabled] = await Promise.all([
    searchParams,
    LOGIN_VARIANTS[variant].google ? isGoogleLoginEnabled() : false,
  ]);
  const google = params.google ? parseGoogleResult(params.google) : null;
  return (
    <LoginScreen
      variant={variant}
      unauthorized={params.error === "unauthorized"}
      signedIn={Boolean(user)}
      googleEnabled={googleEnabled}
      googleError={google === "ok" ? null : google}
    />
  );
}
