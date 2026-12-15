// Reglas puras para formar equipos con inscripciones individuales (ADR 0003). Las usan la vista de la
// directiva, el motor de sugerencias y las pruebas.
import type { StoredMatchProfile } from "./profile.ts";

export const MIN_TEAM_SIZE = 2;
export const MAX_TEAM_SIZE = 4;

/** Persona que todavía no comparte equipo con nadie. */
export type Individual = {
  userId: string;
  name: string;
  email: string;
  phone: string | null;
  registeredAt: string;
  accepted: boolean;
  /** Pertenece a la UNI: correo institucional o código de alumno válido. */
  isUni: boolean;
  profile: StoredMatchProfile | null;
};

/** Todo equipo debe incluir al menos a una persona de la UNI; las personas externas solas no bastan. */
export const NEEDS_UNI_MESSAGE =
  "El equipo debe incluir al menos a una persona de la UNI (correo @uni.pe o @uni.edu.pe, o código de alumno).";

export function hasUniMember(people: Pick<Individual, "isUni">[]): boolean {
  return people.some((person) => person.isUni);
}

export type SeekState = "BUSCA" | "SIN_PERFIL" | "SOLO";

export function seekState(profile: StoredMatchProfile | null): SeekState {
  if (!profile) return "SIN_PERFIL";
  return profile.lookingForTeam ? "BUSCA" : "SOLO";
}

const STATE_ORDER: Record<SeekState, number> = { BUSCA: 0, SIN_PERFIL: 1, SOLO: 2 };

/** Primero quienes piden equipo y, dentro de cada grupo, quienes llevan más tiempo esperando. */
export function sortIndividuals(people: Individual[]): Individual[] {
  return [...people].sort(
    (a, b) =>
      STATE_ORDER[seekState(a.profile)] - STATE_ORDER[seekState(b.profile)] ||
      a.registeredAt.localeCompare(b.registeredAt),
  );
}

export type SelectionSummary = {
  skills: string[];
  /** Horarios que comparten todas las personas con respuestas. */
  commonAvailability: string[];
  /** Personas sin respuestas, que no entran en la comparación. */
  unknown: number;
};

export function summarizeSelection(people: Pick<Individual, "profile">[]): SelectionSummary {
  const answered = people.flatMap(({ profile }) => (profile?.lookingForTeam ? [profile] : []));
  const [first, ...rest] = answered;
  return {
    skills: [...new Set(answered.flatMap((profile) => profile.skill ?? []))],
    commonAvailability: first
      ? first.availability.filter((slot) => rest.every((profile) => profile.availability.includes(slot)))
      : [],
    unknown: people.length - answered.length,
  };
}

/** Una postulación individual solo se puede disolver si no arrastra trabajo que se borraría con ella. */
export function canJoinNewTeam(team: {
  status: string;
  members: number;
  deliverables: number;
  evaluations: number;
  judgeAssignments: number;
}): boolean {
  return (
    team.status !== "RECHAZADA" &&
    team.members === 1 &&
    team.deliverables === 0 &&
    team.evaluations === 0 &&
    team.judgeAssignments === 0
  );
}

