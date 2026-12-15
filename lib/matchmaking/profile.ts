// Perfil corto de quien se inscribe de forma individual: tres respuestas de un toque, sin campos de texto.
// La base guarda las claves; las etiquetas pueden cambiar sin migrar datos.
import { z } from "zod";

export const SKILLS = {
  NEGOCIOS: "Negocios",
  TECNOLOGIA: "Tecnología",
  DISENO: "Diseño",
  COMUNICACION: "Comunicación",
  INVESTIGACION: "Investigación",
} as const;

export const INTERESTS = {
  EDUCACION: "Educación",
  SALUD: "Salud",
  MEDIO_AMBIENTE: "Medio ambiente",
  ALIMENTACION: "Alimentación",
  EMPLEO: "Empleo",
  INCLUSION: "Inclusión",
} as const;

export const AVAILABILITY = {
  MANANAS: "Mañanas",
  TARDES: "Tardes",
  NOCHES: "Noches",
  FINES_DE_SEMANA: "Fines de semana",
} as const;

export const MAX_INTERESTS = 3;

const keysOf = <T extends Record<string, string>>(options: T) =>
  Object.keys(options) as [keyof T & string, ...(keyof T & string)[]];

// Las respuestas solo son obligatorias para quien pide ayuda para formar equipo.
export const matchProfileSchema = z
  .object({
    lookingForTeam: z.boolean(),
    skill: z.enum(keysOf(SKILLS)).optional(),
    interests: z.array(z.enum(keysOf(INTERESTS))).max(MAX_INTERESTS, `Elige como máximo ${MAX_INTERESTS} temas`),
    availability: z.array(z.enum(keysOf(AVAILABILITY))),
  })
  .superRefine((profile, context) => {
    if (!profile.lookingForTeam) return;
    if (!profile.skill) context.addIssue({ code: "custom", path: ["skill"], message: "Elige una opción" });
    if (!profile.interests.length)
      context.addIssue({ code: "custom", path: ["interests"], message: "Elige al menos un tema" });
    if (!profile.availability.length)
      context.addIssue({ code: "custom", path: ["availability"], message: "Elige al menos un horario" });
  });

export type MatchProfileValues = z.infer<typeof matchProfileSchema>;

export const emptyMatchProfile: MatchProfileValues = {
  lookingForTeam: true,
  skill: undefined,
  interests: [],
  availability: [],
};

export type StoredMatchProfile = {
  lookingForTeam: boolean;
  skill: string | null;
  interests: string[];
  availability: string[];
};

/** Quien prefiere competir solo no conserva las respuestas que haya marcado antes de cambiar de opinión. */
export function storedProfile(profile: MatchProfileValues): StoredMatchProfile {
  if (!profile.lookingForTeam) return { lookingForTeam: false, skill: null, interests: [], availability: [] };
  return {
    lookingForTeam: true,
    skill: profile.skill ?? null,
    interests: [...new Set(profile.interests)],
    availability: [...new Set(profile.availability)],
  };
}

export function labelFor(options: Record<string, string>, value: string): string {
  return options[value] ?? value;
}
