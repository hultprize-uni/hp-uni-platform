import { z } from 'zod'
import { BOOTCAMP_SESSIONS } from '../competition-program.ts'
import type { TimelineEventView } from '../queries/public.ts'

export const BOOTCAMP_MODULES = [
  { id: 'detecta', title: 'Detecta el problema' },
  { id: 'valida', title: 'Valida tu solución' },
  { id: 'pitch', title: 'Prepara tu pitch' },
] as const

const lumaUrl = z.string().trim().max(500).refine(value => {
  if (!value) return true
  const url = URL.parse(value)
  return url?.protocol === 'https:' &&
    ['luma.com', 'lu.ma', 'www.luma.com', 'www.lu.ma'].includes(url.hostname) &&
    !url.username && !url.password && !url.port && url.pathname !== '/'
})

const bootcampSessionSchema = z.object({
  id: z.string().uuid(),
  module: z.enum(['detecta', 'valida', 'pitch']),
  date: z.iso.date(),
  title: z.string().trim().min(1).max(160),
  description: z.string().trim().max(1000),
  speakers: z.string().trim().max(200),
})
export type BootcampSession = z.infer<typeof bootcampSessionSchema>
export const MAX_BOOTCAMP_SESSIONS = 30

export const bootcampDetailsSchema = z.object({
  lumaUrl,
  sessions: z.array(bootcampSessionSchema).max(MAX_BOOTCAMP_SESSIONS)
    .refine(sessions => new Set(sessions.map(session => session.id)).size === sessions.length),
})

const defaultSessions: BootcampSession[] = BOOTCAMP_SESSIONS.map((session, index) => ({
  id: '3bf8b24f-cbc4-4a4e-bcf6-' + String(index + 1).padStart(12, '0'),
  module: BOOTCAMP_MODULES[index < 3 ? 0 : index < 6 ? 1 : 2].id,
  date: session.date,
  title: session.title,
  description: session.description,
  speakers: '',
}))

const legacyBootcampSchema = z.object({
  lumaUrl,
  sessions: z.never().optional(),
  speakers: z.array(z.string().trim().max(200)).length(BOOTCAMP_SESSIONS.length),
  dates: z.array(z.iso.date()).length(BOOTCAMP_SESSIONS.length).default(BOOTCAMP_SESSIONS.map(session => session.date)),
  topics: z.array(z.string().trim().min(1).max(160)).length(BOOTCAMP_SESSIONS.length).default(BOOTCAMP_SESSIONS.map(session => session.title)),
}).transform(details => ({
  lumaUrl: details.lumaUrl,
  sessions: defaultSessions.map((session, index) => ({
    ...session,
    date: details.dates[index],
    title: details.topics[index],
    speakers: details.speakers[index],
  })),
}))

export const storedBootcampDetailsSchema = z.union([bootcampDetailsSchema, legacyBootcampSchema])
export type BootcampDetails = z.infer<typeof bootcampDetailsSchema>
export const emptyBootcampDetails: BootcampDetails = { lumaUrl: '', sessions: defaultSessions }

export function getBootcampProgram(details: BootcampDetails) {
  const sessions = BOOTCAMP_MODULES
    .flatMap(({ id }) => details.sessions.filter(session => session.module === id))
    .map((session, index) => ({ ...session, label: 'Webinar ' + (index + 1) }))
  const dates = sessions.map(session => session.date).sort()
  const start = dates[0] ?? null
  const end = dates.at(-1) ?? null
  const dateLabel = start && end ? new Intl.DateTimeFormat('es-PE', { dateStyle: 'long', timeZone: 'UTC' })
    .formatRange(new Date(start), new Date(end)) : 'Fechas por anunciar'
  return { sessions, start, end, dateLabel }
}

/** Resume el Bootcamp en un solo hito del cronograma. No devuelve hitos si no hay sesiones. */
export function getBootcampMilestones({ start, end }: { start: string | null; end: string | null }): TimelineEventView[] {
  return start ? [{
    id: 'programa-bootcamp',
    title: 'Bootcamp de emprendimiento',
    description: 'Sesiones para desarrollar tu propuesta y preparar el pitch.',
    date: start,
    endDate: end,
    isBootcamp: true,
    order: 0,
  }] : []
}
