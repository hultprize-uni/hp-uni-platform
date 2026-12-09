import type { HomeContent } from './validations/cms-schema'

/** Publish only identities and links validated by the organization. */
export type TeamProfile = { id: string; group: 'campus' | 'area'; role: string; name: string; photo: string; linkedin: string | null }
// Directors, co-directors and the campus director. The 'campus' profile is featured above the rest; array order is display order.
export const TEAM_PROFILES: TeamProfile[] = [
  { id: 'renato-gutierrez', group: 'campus', role: 'Campus Director', name: 'Renato Gutiérrez', photo: '/equipo/renato-gutierrez.webp', linkedin: 'https://www.linkedin.com/in/renato-gutierrez/' },
  { id: 'sheyla-jaramillo', group: 'area', role: 'Directora de Marketing', name: 'Sheyla Jaramillo', photo: '/equipo/sheyla-jaramillo.webp', linkedin: 'https://www.linkedin.com/in/sheyla-jaramillo-castro-15163932a/' },
  { id: 'diego-lopez', group: 'area', role: 'Director de Partnership', name: 'Diego López', photo: '/equipo/diego-lopez.webp', linkedin: 'https://www.linkedin.com/in/diegolopezmoreno/' },
  { id: 'diego-pinedo', group: 'area', role: 'Director de TI', name: 'Diego Pinedo', photo: '/equipo/diego-pinedo.webp', linkedin: 'https://www.linkedin.com/in/diego-alonso-pinedo-aponte-998ab1351/' },
  { id: 'thais-rojas', group: 'area', role: 'Co-directora de Logística y Finanzas', name: 'Thaís Rojas', photo: '/equipo/thais-rojas.webp', linkedin: 'https://www.linkedin.com/in/tha%C3%ADs-rojas-17d29c20/' },
  { id: 'russbeltran-warthon', group: 'area', role: 'Co-director de Logística y Finanzas', name: 'Russbeltran Warthon', photo: '/equipo/russbeltran-warthon.webp', linkedin: 'https://www.linkedin.com/in/russbeltran-humberto-warthon-paliza-4195a2389/' },
]
export function httpsUrl(value: string | null | undefined, hostname?: string): string | null {
  if (!value) return null
  try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password && (!hostname || url.hostname === hostname) ? url.href : null } catch { return null }
}
export const WHATSAPP_GROUP_URL = httpsUrl(process.env.NEXT_PUBLIC_WHATSAPP_GROUP_URL, 'chat.whatsapp.com')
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
