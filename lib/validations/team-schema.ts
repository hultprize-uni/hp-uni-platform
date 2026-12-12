import { z } from "zod";
import { matchProfileSchema } from "../matchmaking/profile.ts";

// Código de alumno UNI: 8 dígitos (año + correlativo) y una letra. Ej.: 20231234A
export const UNI_CODE_PATTERN = /^\d{8}[A-Za-z]$/;
export const PROJECT_DESCRIPTION_MAX = 1000;
const UNI_EMAIL_DOMAINS = ["@uni.pe", "@uni.edu.pe"];
// Admite letras de cualquier idioma, espacios, puntos, apóstrofos y guiones.
const PERSON_NAME_PATTERN = /^\p{L}[\p{L}\p{M}'’. -]*$/u;
// Admite un "+" inicial para el código de país; el resto son dígitos y espacios.
const PHONE_PATTERN = /^\+?[0-9 ]+$/;
const countDigits = (value: string) => value.replace(/\D/g, "").length;

export function isUniMember(member: { email: string; universityCode?: string }): boolean {
  const email = member.email.trim().toLowerCase();
  const hasUniEmail = UNI_EMAIL_DOMAINS.some((domain) => email.endsWith(domain));
  const hasUniCode = !!member.universityCode && UNI_CODE_PATTERN.test(member.universityCode.trim());
  return hasUniEmail || hasUniCode;
}

export const memberSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(3, "El nombre completo debe tener al menos 3 caracteres")
    .max(120, "El nombre es demasiado largo")
    .regex(PERSON_NAME_PATTERN, "El nombre solo puede tener letras, espacios, apóstrofos y guiones"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Ingresa un correo electrónico válido")
    .max(254),
  // Opcional: solo los integrantes de la UNI tienen código. Si se llena, debe tener formato UNI.
  universityCode: z
    .string()
    .trim()
    .regex(UNI_CODE_PATTERN, "El código UNI tiene 8 dígitos y una letra (ej. 20231234A)")
    .optional()
    .or(z.literal("")),
  phone: z
    .string()
    .trim()
    .max(20, "El número de celular es demasiado largo")
    .regex(PHONE_PATTERN, "El celular solo debe contener números")
    .refine((value) => countDigits(value) >= 9, "El número de celular debe tener al menos 9 dígitos")
    // 15 dígitos es el máximo de un número internacional (E.164).
    .refine((value) => countDigits(value) <= 15, "El número de celular no puede tener más de 15 dígitos"),
});

export const teamNameSchema = z
  .string()
  .trim()
  .min(3, "El nombre del equipo debe tener al menos 3 caracteres")
  .max(80, "El nombre del equipo es demasiado largo")
  .regex(/\p{L}/u, "El nombre del equipo debe incluir al menos una letra");

export const teamRegistrationSchema = z
  .object({
    teamName: teamNameSchema.optional().or(z.literal("")),
    // Opcional y solo para equipos (NEC-03).
    projectDescription: z
      .string()
      .trim()
      .max(PROJECT_DESCRIPTION_MAX, `La descripción admite hasta ${PROJECT_DESCRIPTION_MAX} caracteres`)
      .optional()
      .or(z.literal("")),
    registrationType: z.enum(["INDIVIDUAL", "TEAM"], {
      message: "Debes seleccionar el tipo de inscripción",
    }),
    members: z
      .array(memberSchema)
      .min(1, "Debe registrarse al menos 1 integrante")
      .max(4, "Un equipo no puede tener más de 4 integrantes"),
    // Perfil para buscar equipo; solo se guarda en inscripciones individuales.
    matchProfile: matchProfileSchema.optional(),
    // Posición del líder en `members`. Si se omite, lidera el primer integrante.
    leaderIndex: z.number().int().min(0).optional(),
  })
  .refine((data) => data.registrationType !== "INDIVIDUAL" || data.members.length === 1, {
    message: "La inscripción individual es de una sola persona",
    path: ["members"],
  })
  .refine((data) => (data.leaderIndex ?? 0) < data.members.length, {
    message: "Elige como líder a uno de los integrantes",
    path: ["leaderIndex"],
  })
  .refine(
    (data) => {
      if (data.registrationType === "TEAM") {
        return !!data.teamName && data.teamName.trim().length >= 3;
      }
      return true;
    },
    {
      message: "El nombre del equipo es obligatorio para inscripciones grupales",
      path: ["teamName"],
    }
  )
  .refine(
    (data) => {
      // Los correos vacíos no cuentan como repetidos: ya fallan en la validación de cada campo.
      const emails = data.members.flatMap((member) => member.email.trim().toLowerCase() || []);
      return new Set(emails).size === emails.length;
    },
    {
      message: "Cada integrante debe usar un correo distinto",
      path: ["members"],
    }
  )
  .refine(
    (data) => {
      const codes = data.members.flatMap((member) => member.universityCode?.trim().toUpperCase() || []);
      return new Set(codes).size === codes.length;
    },
    {
      message: "Cada integrante debe tener un código UNI distinto",
      path: ["members"],
    }
  )
  // La regla UNI aplica a equipos completos. Una inscripción individual puede ser de una persona
  // externa a la UNI: el grupo que forme después con otros participantes es el que debe cumplirla.
  .refine((data) => data.registrationType === "INDIVIDUAL" || data.members.some(isUniMember), {
    message:
      "Al menos uno de los integrantes debe pertenecer a la UNI (correo @uni.pe / @uni.edu.pe o código UNI válido)",
    path: ["members"],
  });

export type MemberFormValues = z.infer<typeof memberSchema>;
export type TeamRegistrationFormValues = z.infer<typeof teamRegistrationSchema>;
