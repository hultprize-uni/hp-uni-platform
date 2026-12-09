// Orquestación del registro de equipos (Issue #3, deuda saldada en #11) independiente del framework.
// User.id debe ser el UUID de Supabase Auth (lib/auth/AGENTS.md §3.3): por eso primero se crean las
// cuentas en Auth y luego Team + Users en una sola escritura de Prisma, con compensación si algo falla.
import type { TeamRegistrationFormValues } from "../validations/team-schema.ts";

export type RegistrationMember = { name: string; email: string; universityCode?: string; phone: string };

export interface PostulanteAuthAdmin {
  // Crea la cuenta sin contraseña y con app_metadata.role = "POSTULANTE" (sin acceso a paneles).
  createPostulante(member: RegistrationMember): Promise<{ id: string }>;
  deleteCreatedUser(authUserId: string): Promise<void>;
}

export interface TeamRegistrationStore {
  findExistingEmails(emails: string[]): Promise<string[]>;
  enqueueIndividual(member: RegistrationMember & { authUserId: string }): Promise<{ id: string; name: string } | null>;
  // Debe ser atómico (una sola escritura anidada o transacción).
  createTeamWithMembers(input: {
    teamName: string;
    projectDescription: string | null;
    members: (RegistrationMember & { authUserId: string; isLeader: boolean })[];
  }): Promise<{ teamId: string }>;
}

export class DuplicateEmailError extends Error {}

export type TeamRegistrationResult =
  | { ok: true; teamId: string; teamName: string }
  | { ok: true; teamId: null; teamName: null }
  | { ok: false; code: "DUPLICATE"; emails: string[] }
  | { ok: false; code: "UNAVAILABLE" | "ROLLED_BACK" | "RECONCILIATION_REQUIRED" };

// La descripción del proyecto solo se guarda en inscripciones de equipo y cuando no está vacía.
export function projectDescriptionFor(data: TeamRegistrationFormValues): string | null {
  if (data.registrationType !== "TEAM") return null;
  return data.projectDescription?.trim() || null;
}

export async function registerTeam(
  data: TeamRegistrationFormValues, // ya validado con teamRegistrationSchema
  store: TeamRegistrationStore,
  auth: PostulanteAuthAdmin,
): Promise<TeamRegistrationResult> {
  const members: RegistrationMember[] = data.members.map((member) => ({
    name: member.fullName.trim(),
    email: member.email.trim().toLowerCase(),
    universityCode: member.universityCode ? member.universityCode.trim().toUpperCase() : undefined,
    phone: member.phone.trim(),
  }));

  try {
    const existing = await store.findExistingEmails(members.map((member) => member.email));
    if (existing.length) return { ok: false, code: "DUPLICATE", emails: existing };
  } catch {
    return { ok: false, code: "UNAVAILABLE" };
  }

  const created: string[] = [];
  const rollback = async (): Promise<boolean> => {
    try {
      for (const id of created) await auth.deleteCreatedUser(id);
      return true;
    } catch {
      return false;
    }
  };

  const linked: (RegistrationMember & { authUserId: string; isLeader: boolean })[] = [];
  for (const [index, member] of members.entries()) {
    try {
      const { id } = await auth.createPostulante(member);
      created.push(id);
      linked.push({ ...member, authUserId: id, isLeader: index === 0 });
    } catch (error) {
      const cleaned = await rollback();
      if (!cleaned) return { ok: false, code: "RECONCILIATION_REQUIRED" };
      return error instanceof DuplicateEmailError
        ? { ok: false, code: "DUPLICATE", emails: [member.email] }
        : { ok: false, code: "UNAVAILABLE" };
    }
  }

  try {
    if (data.registrationType === "INDIVIDUAL") {
      const team = await store.enqueueIndividual(linked[0]);
      return team ? { ok: true, teamId: team.id, teamName: team.name } : { ok: true, teamId: null, teamName: null };
    }

    const teamName = data.teamName?.trim();
    if (!teamName) throw new Error("Falta el nombre del equipo.");
    const { teamId } = await store.createTeamWithMembers({
      teamName,
      projectDescription: projectDescriptionFor(data),
      members: linked,
    });
    return { ok: true, teamId, teamName };
  } catch (error) {
    const cleaned = await rollback();
    if (!cleaned) return { ok: false, code: "RECONCILIATION_REQUIRED" };
    if (error instanceof DuplicateEmailError) return { ok: false, code: "DUPLICATE", emails: [] };
    return { ok: false, code: "ROLLED_BACK" };
  }
}
