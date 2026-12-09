import type { TeamStatusValue } from "@/lib/admin/team-review";
import { pillClass, type Tone } from "./ui";

export const STATUS_VIEW: Record<TeamStatusValue, { label: string; tone: Tone }> = {
  PENDIENTE: { label: "Pendiente", tone: "warning" },
  ACEPTADA: { label: "Admitido", tone: "success" },
  RECHAZADA: { label: "Rechazado", tone: "danger" },
};

export function TeamStatusBadge({ status }: { status: TeamStatusValue }) {
  const view = STATUS_VIEW[status];
  return <span className={pillClass(view.tone)}>{view.label}</span>;
}
