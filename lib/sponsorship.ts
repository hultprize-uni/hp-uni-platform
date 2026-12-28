import type { PartnerView } from './queries/public.ts'

/**
 * Niveles de patrocinio de la edición 2027 y agrupación de las entidades publicadas en el CMS.
 * Los montos se muestran solo cuando SPONSOR_PRICES_PUBLISHED es "true": la organización debe confirmarlos antes.
 */

export type SponsorLevel = {
  id: 'aliado' | 'premium' | 'principal'
  name: string
  price: number
  summary: string
  benefits: readonly string[]
}

/** De menor a mayor: cada nivel incluye los beneficios del anterior. */
export const SPONSOR_LEVELS: readonly SponsorLevel[] = [
  {
    id: 'aliado',
    name: 'Aliado',
    price: 2000,
    summary: 'Para sumarse a la comunidad.',
    benefits: ['Logo en la web y en el carrusel de alianzas', 'Mención en redes durante el bootcamp', 'Certificado de patrocinio'],
  },
  {
    id: 'premium',
    name: 'Premium',
    price: 3000,
    summary: 'Para trabajar de cerca con los equipos.',
    benefits: ['Logo en la web, el escenario y las piezas impresas', 'Stand en la semifinal y la final', 'Mentoría a equipos durante enero', 'Todo lo de Aliado'],
  },
  {
    id: 'principal',
    name: 'Principal',
    price: 5000,
    summary: 'Para poner tu nombre en la final.',
    benefits: ['Logo destacado en la web, el escenario y las credenciales', 'Un puesto en el jurado de la final', 'Charla de 20 minutos en el bootcamp', 'Nombre del premio de la final', 'Todo lo de Premium'],
  },
]

export function sponsorPricesPublished(value = process.env.SPONSOR_PRICES_PUBLISHED) {
  return value?.trim() === 'true'
}

/** Formato de monto en soles con separador de miles, por ejemplo «S/ 5 000». */
export function formatSoles(amount: number) {
  return `S/ ${String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0')}`
}

export function sponsorMailto(email: string, { level, person }: { level?: string; person?: string } = {}) {
  const request = level ? `Quiero ser sponsor ${level} de Hult Prize at UNI 2027` : 'Quiero apoyar Hult Prize at UNI 2027'
  const subject = person ? `Para ${person}: ${request}` : request
  return `mailto:${email}?subject=${encodeURIComponent(subject)}`
}

const levelOf = (partner: PartnerView) => partner.category?.trim().toLocaleLowerCase('es-PE')

export function isPremium(partner: PartnerView) {
  return levelOf(partner) === 'premium'
}

/** La categoría del CMS decide el lugar de cada entidad; un patrocinador sin categoría conocida queda en `sponsors`. */
export function groupPartners(partners: readonly PartnerView[]) {
  const isAlly = (partner: PartnerView) => partner.type === 'ALIADO' || levelOf(partner) === 'aliado'
  const isMain = (partner: PartnerView) => !isAlly(partner) && levelOf(partner) === 'principal'
  return {
    main: partners.filter(isMain),
    sponsors: partners.filter(partner => !isAlly(partner) && !isMain(partner)),
    allies: partners.filter(isAlly),
  }
}
