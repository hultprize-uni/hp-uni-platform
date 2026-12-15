// Motor de sugerencias (ADR 0003): una regla de puntaje, sin modelo de IA, para que cada grupo propuesto se
// pueda explicar. Funciones puras.
import { MAX_TEAM_SIZE, MIN_TEAM_SIZE, type Individual } from "./team-formation.ts";

export type Candidate = {
  userId: string;
  registeredAt: string;
  /** Pertenece a la UNI. Todo grupo sugerido necesita al menos una persona así. */
  isUni: boolean;
  skill: string;
  interests: string[];
  availability: string[];
};

export type GroupFit = {
  /** De 0 a 100. */
  score: number;
  skills: string[];
  commonAvailability: string[];
  /** Temas que interesan al menos a dos personas del grupo. */
  sharedInterests: string[];
};

export type Suggestion = GroupFit & { memberIds: string[] };

const SKILL_WEIGHT = 40;
const ONE_SLOT_POINTS = 20;
const SEVERAL_SLOTS_POINTS = 35;
const INTEREST_WEIGHT = 25;

/** Solo entran quienes pidieron equipo y respondieron las tres preguntas. */
export function toCandidates(people: Individual[]): Candidate[] {
  return people.flatMap(({ userId, registeredAt, isUni, profile }) =>
    profile?.lookingForTeam && profile.skill && profile.interests.length && profile.availability.length
      ? [
          {
            userId,
            registeredAt,
            isUni,
            skill: profile.skill,
            interests: profile.interests,
            availability: profile.availability,
          },
        ]
      : [],
  );
}

/** Puntaje de un grupo, o `null` si no existe ningún horario en el que todos puedan reunirse. */
export function scoreGroup(members: Candidate[]): GroupFit | null {
  const [first, ...rest] = members;
  if (!first) return null;
  const commonAvailability = first.availability.filter((slot) =>
    rest.every((member) => member.availability.includes(slot)),
  );
  if (!commonAvailability.length) return null;

  const skills = [...new Set(members.map((member) => member.skill))];
  let pairs = 0;
  let pairsWithTopic = 0;
  const sharedInterests = new Set<string>();
  members.forEach((member, index) => {
    for (const other of members.slice(index + 1)) {
      pairs += 1;
      const shared = member.interests.filter((topic) => other.interests.includes(topic));
      if (shared.length) pairsWithTopic += 1;
      for (const topic of shared) sharedInterests.add(topic);
    }
  });

  const score =
    (SKILL_WEIGHT * skills.length) / members.length +
    (commonAvailability.length > 1 ? SEVERAL_SLOTS_POINTS : ONE_SLOT_POINTS) +
    (pairs ? (INTEREST_WEIGHT * pairsWithTopic) / pairs : 0);

  return { score: Math.round(score), skills, commonAvailability, sharedInterests: [...sharedInterests] };
}

export function pairKey(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

function fit(members: Candidate[], excluded: ReadonlySet<string>): GroupFit | null {
  const blocked = members.some((member, index) =>
    members.slice(index + 1).some((other) => excluded.has(pairKey(member.userId, other.userId))),
  );
  return blocked ? null : scoreGroup(members);
}

const hasUni = (group: Candidate[]) => group.some((member) => member.isUni);

const byWaitingTime = (a: Candidate, b: Candidate) =>
  a.registeredAt.localeCompare(b.registeredAt) || a.userId.localeCompare(b.userId);

/**
 * Reparte a las personas en grupos de 2 a 4 con tamaños parejos. `excluded` contiene las parejas que no deben
 * volver a proponerse porque alguien ya rechazó compartir equipo. Quien no encaja queda fuera de la ronda.
 */
export function suggestGroups(candidates: Candidate[], excluded: ReadonlySet<string> = new Set()): Suggestion[] {
  const waiting = [...candidates].sort(byWaitingTime);
  const groups: Candidate[][] = [];
  const alone: Candidate[] = [];

  while (waiting.length) {
    const size = Math.ceil(waiting.length / Math.ceil(waiting.length / MAX_TEAM_SIZE));
    // Cada grupo empieza por quien lleva más tiempo esperando y suma a quien más le aporta.
    const group = [waiting.shift() as Candidate];
    while (group.length < size) {
      let best = -1;
      let bestScore = -1;
      waiting.forEach((candidate, index) => {
        const score = fit([...group, candidate], excluded)?.score ?? -1;
        if (score > bestScore) {
          best = index;
          bestScore = score;
        }
      });
      if (best < 0) break;
      group.push(...waiting.splice(best, 1));
    }
    if (group.length >= MIN_TEAM_SIZE) groups.push(group);
    else alone.push(...group);
  }

  for (const candidate of alone) {
    let best: Candidate[] | null = null;
    let bestScore = -1;
    for (const group of groups) {
      if (group.length >= MAX_TEAM_SIZE) continue;
      const score = fit([...group, candidate], excluded)?.score ?? -1;
      if (score > bestScore) {
        best = group;
        bestScore = score;
      }
    }
    best?.push(candidate);
  }

  // Un equipo sin nadie de la UNI no se puede formar: se intenta corregir y, si no se puede, se descarta.
  ensureUniMembers(groups, excluded);
  const valid = groups.filter(hasUni);
  swapWhileBetter(valid, excluded);

  return valid
    .map((group) => {
      const members = [...group].sort(byWaitingTime);
      return { ...(scoreGroup(members) as GroupFit), memberIds: members.map((member) => member.userId) };
    })
    .sort((a, b) => b.score - a.score);
}

// Para cada grupo sin personas de la UNI, intercambia a alguien por una persona UNI de otro grupo que tenga más de
// una, siempre que ambos grupos sigan teniendo horario en común. Elige el intercambio de mayor puntaje total.
function ensureUniMembers(groups: Candidate[][], excluded: ReadonlySet<string>) {
  for (let target = 0; target < groups.length; target++) {
    if (hasUni(groups[target])) continue;
    let best: { donor: number; outgoing: number; incoming: number; total: number } | null = null;
    groups.forEach((donor, donorIndex) => {
      if (donorIndex === target || donor.filter((member) => member.isUni).length < 2) return;
      donor.forEach((uni, incoming) => {
        if (!uni.isUni) return;
        groups[target].forEach((_, outgoing) => {
          const receiving = fit(groups[target].with(outgoing, uni), excluded);
          const giving = fit(donor.with(incoming, groups[target][outgoing]), excluded);
          if (receiving && giving && receiving.score + giving.score > (best?.total ?? -1)) {
            best = { donor: donorIndex, outgoing, incoming, total: receiving.score + giving.score };
          }
        });
      });
    });
    if (!best) continue;
    const { donor, outgoing, incoming } = best as { donor: number; outgoing: number; incoming: number };
    const received = groups[donor][incoming];
    groups[donor] = groups[donor].with(incoming, groups[target][outgoing]);
    groups[target] = groups[target].with(outgoing, received);
  }
}

// Intercambia personas entre grupos mientras suba el puntaje total. Termina porque cada cambio lo aumenta. Ningún
// intercambio deja a un grupo sin personas de la UNI.
function swapWhileBetter(groups: Candidate[][], excluded: ReadonlySet<string>) {
  let improved = true;
  while (improved) {
    improved = false;
    for (let i = 0; i < groups.length; i++) {
      for (let j = i + 1; j < groups.length; j++) {
        for (let a = 0; a < groups[i].length; a++) {
          for (let b = 0; b < groups[j].length; b++) {
            const left = groups[i].with(a, groups[j][b]);
            const right = groups[j].with(b, groups[i][a]);
            const newLeft = fit(left, excluded);
            const newRight = fit(right, excluded);
            if (!newLeft || !newRight || !hasUni(left) || !hasUni(right)) continue;
            const before = (scoreGroup(groups[i])?.score ?? 0) + (scoreGroup(groups[j])?.score ?? 0);
            if (newLeft.score + newRight.score > before) {
              groups[i] = left;
              groups[j] = right;
              improved = true;
            }
          }
        }
      }
    }
  }
}

/** Equipo con lugar libre. `profiles` contiene solo a los integrantes que respondieron las preguntas. */
export type OpenTeam = { teamId: string; teamName: string; memberIds: string[]; profiles: Candidate[] };

export type Completion = {
  teamId: string;
  teamName: string;
  size: number;
  userId: string;
  /** `null` cuando nadie del equipo respondió las preguntas y no hay con qué comparar. */
  score: number | null;
  commonAvailability: string[];
};

/** Para cada equipo con lugar libre, la persona sola que mejor encaja. Nadie se sugiere a dos equipos. */
export function suggestCompletions(
  teams: OpenTeam[],
  candidates: Candidate[],
  excluded: ReadonlySet<string> = new Set(),
): Completion[] {
  const waiting = [...candidates].sort(byWaitingTime);
  const completions: Completion[] = [];
  // Primero los equipos más pequeños, que son los que más necesitan gente.
  for (const team of [...teams].sort((a, b) => a.memberIds.length - b.memberIds.length)) {
    let best = -1;
    let bestFit: GroupFit | null = null;
    for (const [index, candidate] of waiting.entries()) {
      if (team.memberIds.some((id) => excluded.has(pairKey(id, candidate.userId)))) continue;
      if (!team.profiles.length) {
        best = index;
        break;
      }
      const result = scoreGroup([...team.profiles, candidate]);
      if (result && result.score > (bestFit?.score ?? -1)) {
        best = index;
        bestFit = result;
      }
    }
    if (best < 0) continue;
    const [chosen] = waiting.splice(best, 1);
    completions.push({
      teamId: team.teamId,
      teamName: team.teamName,
      size: team.memberIds.length,
      userId: chosen.userId,
      score: bestFit?.score ?? null,
      commonAvailability: bestFit?.commonAvailability ?? [],
    });
  }
  return completions;
}
