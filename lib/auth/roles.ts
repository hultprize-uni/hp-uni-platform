export type Role = "ADMIN" | "JURADO" | "POSTULANTE";
export type PanelPath = "/admin" | "/jurado" | "/portal";

// Only pass app_metadata from an identity validated by Supabase on the server.
export function parseRole(value: unknown): Role | null {
  return value === "ADMIN" || value === "JURADO" || value === "POSTULANTE"
    ? value
    : null;
}

export function panelForRole(role: Role | null): PanelPath | null {
  if (role === "ADMIN") return "/admin";
  if (role === "JURADO") return "/jurado";
  if (role === "POSTULANTE") return "/portal";
  return null;
}

export function requiredPanelRole(pathname: string): Role | null {
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return "ADMIN";
  if (pathname === "/jurado" || pathname.startsWith("/jurado/")) return "JURADO";
  if (pathname === "/portal" || pathname.startsWith("/portal/")) return "POSTULANTE";
  return null;
}

const LOGIN_PATHS: Record<Role, string> = {
  ADMIN: "/login/admin",
  JURADO: "/login/jurado",
  POSTULANTE: "/login",
};

/** Pantalla de acceso que corresponde a quien intenta entrar a la sección de un rol. */
export const loginPathFor = (role: Role): string => LOGIN_PATHS[role];

export const isLoginPath = (pathname: string): boolean => Object.values(LOGIN_PATHS).includes(pathname);

export function accessRedirect(
  pathname: string,
  identity: { role: Role | null } | null,
): string | null {
  const required = requiredPanelRole(pathname);
  if (required) {
    if (!identity) return loginPathFor(required);
    if (identity.role === required) return null;
    return panelForRole(identity.role) ?? `${loginPathFor(required)}?error=unauthorized`;
  }
  if (isLoginPath(pathname) && identity) return panelForRole(identity.role);
  return null;
}
