import type { TeamKind, TeamStatusValue } from "@/lib/admin/team-review";

/** URL de la pestaña Inscripciones con los filtros activos; omite los valores por defecto. */
export function enrollmentsHref(params: {
  q?: string;
  estado?: TeamStatusValue | null;
  tipo?: TeamKind | null;
  page?: number;
}): string {
  const query = new URLSearchParams();
  if (params.q) query.set("q", params.q);
  if (params.estado) query.set("estado", params.estado);
  if (params.tipo) query.set("tipo", params.tipo);
  if (params.page && params.page > 1) query.set("page", String(params.page));
  const text = query.toString();
  return text ? `/admin/inscripciones?${text}` : "/admin/inscripciones";
}
