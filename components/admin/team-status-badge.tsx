import { TEAM_STATUS_LABELS, type TeamStatusValue } from "@/lib/admin/team-review";

const STYLES: Record<TeamStatusValue, string> = {
  PENDIENTE: "border-brand-yellow/30 bg-brand-yellow/10 text-brand-yellow",
  ACEPTADA: "border-brand-cyan/30 bg-brand-cyan/10 text-brand-cyan",
  RECHAZADA: "border-brand-pink/30 bg-brand-pink/10 text-brand-pink-3",
};

export function TeamStatusBadge({ status }: { status: TeamStatusValue }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.7rem] font-medium ${STYLES[status]}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {TEAM_STATUS_LABELS[status]}
    </span>
  );
}
