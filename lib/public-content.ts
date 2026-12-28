import type { HomeContent } from './validations/cms-schema'

export function httpsUrl(value: string | null | undefined, hostname?: string): string | null {
  if (!value) return null
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password && (!hostname || url.hostname === hostname) ? url.href : null } catch { return null }
}
export const REGISTRATION_URL = httpsUrl(process.env.NEXT_PUBLIC_REGISTRATION_URL) ?? '/registro'

export const DEFAULT_HOME_TEXT = {
  heroTitle: 'Tu idea. Tu equipo. Tu impacto.',
  heroSubtitle: 'Emprende desde la UNI. Encuentra equipo y transforma una idea en impacto.',
  ctaLabel: 'Quiero participar',
  matchmakingLabel: 'Busco equipo',
  headerCtaLabel: 'Inscríbete',
  aboutHeading: 'De una idea a algo real.',
  aboutText: 'Una competencia de emprendimiento para resolver desafíos sociales y ambientales desde la universidad.',
  aboutCtaLabel: 'Conoce cómo es el recorrido',
  footerHeading: '¿Te animas a cambiar el mundo desde la UNI? Postula tu idea hoy.',
  footerCtaLabel: 'Inscríbete aquí',
  registrationOpen: true,
} satisfies Omit<HomeContent, 'ctaHref'>

export function getRegistrationHref(home: HomeContent | null): string | null {
  if (!home) return REGISTRATION_URL
  if (!home.registrationOpen) return null
  return home.ctaHref.startsWith('/') ? home.ctaHref : httpsUrl(home.ctaHref) ?? REGISTRATION_URL
}

/** Iniciales de las dos primeras palabras, para las personas sin foto. */
export const initials = (name: string) => name.split(' ').slice(0, 2).map(word => word.charAt(0)).join('')
