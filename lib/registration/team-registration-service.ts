// Orquestación del registro de equipos (Issue #3, deuda saldada en #11) independiente del framework.
// User.id debe ser el UUID de Supabase Auth (lib/auth/AGENTS.md §3.3): por eso primero se crean las
// cuentas en Auth y luego Team + Users en una sola escritura de Prisma, con compensación si algo falla.
import type { TeamRegistrationFormValues } from "../validations/team-schema.ts";
import { storedProfile, type StoredMatchProfile } from "../matchmaking/profile.ts";
import { INDIVIDUAL_TEAM_PREFIX } from "./individual-team.ts";

export type RegistrationMember = { name: string; email: string; universityCode?: string; phone: string };

export interface PostulanteAuthAdmin {
  // Crea la cuenta sin contraseña y con app_metadata.role = "POSTULANTE" (sin acceso a paneles).
  createPostulante(member: RegistrationMember): Promise<{ id: string }>;
  deleteCreatedUser(authUserId: string): Promise<void>;
}

export interface TeamRegistrationStore {
  findExistingEmails(emails: string[]): Promise<string[]>;
  // Compara sin distinguir mayúsculas.
  findExistingUniversityCodes(codes: string[]): Promise<string[]>;
  // Debe ser atómico (una sola escritura anidada o transacción).
  createTeamWithMembers(input: {
    teamName: string;
    projectDescription: string | null;
    matchProfile: StoredMatchProfile | null;
    members: (RegistrationMember & { authUserId: string; isLeader: boolean })[];
  }): Promise<{ teamId: string }>;
}

export class DuplicateEmailError extends Error {}
export class DuplicateUniversityCodeError extends Error {}

export type TeamRegistrationResult =
  | { ok: true; teamId: string; teamName: string }
  | { ok: false; code: "DUPLICATE"; emails: string[] }
  | { ok: false; code: "DUPLICATE_CODE" | "UNAVAILABLE" | "ROLLED_BACK" | "RECONCILIATION_REQUIRED" };

export function teamNameFor(data: TeamRegistrationFormValues): string {
  return data.registrationType === "TEAM" && data.teamName
    ? data.teamName.trim()
    : `${INDIVIDUAL_TEAM_PREFIX}${data.members[0].fullName.trim()}`;
}

// La descripción del proyecto solo se guarda en inscripciones de equipo y cuando no está vacía.
export function projectDescriptionFor(data: TeamRegistrationFormValues): string | null {
  if (data.registrationType !== "TEAM") return null;
  return data.projectDescription?.trim() || null;
}

export function matchProfileFor(data: TeamRegistrationFormValues): StoredMatchProfile | null {
  return data.registrationType === "INDIVIDUAL" && data.matchProfile ? storedProfile(data.matchProfile) : null;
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

    // Un código UNI identifica a una sola persona, aunque se inscriba con otro correo.
    const codes = members.flatMap((member) => member.universityCode ?? []);
    if (codes.length && (await store.findExistingUniversityCodes(codes)).length)
      return { ok: false, code: "DUPLICATE_CODE" };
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
      linked.push({ ...member, authUserId: id, isLeader: index === (data.leaderIndex ?? 0) });
    } catch (error) {
      const cleaned = await rollback();
      if (!cleaned) return { ok: false, code: "RECONCILIATION_REQUIRED" };
      return error instanceof DuplicateEmailError
        ? { ok: false, code: "DUPLICATE", emails: [member.email] }
        : { ok: false, code: "UNAVAILABLE" };
    }
  }

  const teamName = teamNameFor(data);
  try {
    const { teamId } = await store.createTeamWithMembers({
      teamName,
      projectDescription: projectDescriptionFor(data),
      matchProfile: matchProfileFor(data),
      members: linked,
    });
    return { ok: true, teamId, teamName };
  } catch (error) {
    const cleaned = await rollback();
    if (!cleaned) return { ok: false, code: "RECONCILIATION_REQUIRED" };
    if (error instanceof DuplicateEmailError) return { ok: false, code: "DUPLICATE", emails: [] };
    if (error instanceof DuplicateUniversityCodeError) return { ok: false, code: "DUPLICATE_CODE" };
    return { ok: false, code: "ROLLED_BACK" };
  }
}
