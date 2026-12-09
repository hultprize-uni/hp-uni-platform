// Presentación resumida de los integrantes de un equipo en la lista de inscripciones (ADM-03).
import { isUniMember } from "../validations/team-schema.ts";

type MemberLike = { name: string; email: string; universityCode: string | null; isLeader: boolean };

/** Muestra hasta `max` nombres (líder primero) y cuántos quedan fuera. */
export function summarizeMembers<T extends MemberLike>(members: T[], max = 2): { shown: T[]; extra: number } {
  const ordered = [...members].sort((a, b) => Number(b.isLeader) - Number(a.isLeader));
  return { shown: ordered.slice(0, max), extra: Math.max(ordered.length - max, 0) };
}

/** NEC-03: la inscripción exige al menos un alumno UNI; se marca a quien cumple. */
export function isUniMemberView(member: { email: string; universityCode: string | null }): boolean {
  return isUniMember({ email: member.email, universityCode: member.universityCode ?? undefined });
}

/** Enlace de WhatsApp a partir de un celular peruano o con prefijo internacional; null si no es utilizable. */
export function whatsappLink(phone: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/[^\d]/g, "");
  if (digits.length < 9 || digits.length > 15) return null;
  const international = digits.length === 9 ? `51${digits}` : digits;
  return `https://wa.me/${international}`;
}
