import type { TeamMemberView } from "@/lib/queries/admin-teams";
import { isUniMemberView, summarizeMembers } from "@/lib/admin/member-summary";

/** Integrantes en una línea: hasta dos nombres, marca UNI y cuántos quedan fuera. */
export function TeamMembersInline({ members }: { members: TeamMemberView[] }) {
  const { shown, extra } = summarizeMembers(members);
  return (
    <p className="text-sm text-white/80">
      {shown.map((member, index) => (
        <span key={member.id}>
          {index > 0 && ", "}
          <span className="break-words">{member.name}</span>
          {isUniMemberView(member) && (
            <span className="ml-1.5 rounded border border-brand-cyan/40 px-1 py-px align-middle text-[0.65rem] font-semibold text-brand-cyan">
              UNI
            </span>
          )}
        </span>
      ))}
      {extra > 0 && <span className="ml-1.5 text-white/50">y {extra} más</span>}
    </p>
  );
}
