import { z } from 'zod'
import { BOOTCAMP_SESSIONS } from '../competition-program.ts'

const defaultTopics = BOOTCAMP_SESSIONS.map(session => session.title)

export const bootcampDetailsSchema = z.object({
  lumaUrl: z.string().trim().max(500).refine(value => {
    if (!value) return true
    const url = URL.parse(value)
    return url?.protocol === 'https:' &&
      ['luma.com', 'lu.ma', 'www.luma.com', 'www.lu.ma'].includes(url.hostname) &&
      !url.username && !url.password && !url.port && url.pathname !== '/'
  }),
  speakers: z.array(z.string().trim().max(200)).length(BOOTCAMP_SESSIONS.length),
  dates: z.array(z.iso.date()).length(BOOTCAMP_SESSIONS.length).default(BOOTCAMP_SESSIONS.map(session => session.date)),
  topics: z.array(z.string().trim().min(1).max(160)).length(BOOTCAMP_SESSIONS.length).default(defaultTopics),
})

export type BootcampDetails = z.infer<typeof bootcampDetailsSchema>

export const emptyBootcampDetails: BootcampDetails = {
  lumaUrl: '',
  speakers: BOOTCAMP_SESSIONS.map(() => ''),
  dates: BOOTCAMP_SESSIONS.map(session => session.date),
  topics: defaultTopics,
}

export function getBootcampProgram(details: BootcampDetails) {
  const sessions = BOOTCAMP_SESSIONS.map((session, index) => ({
    ...session,
    date: details.dates[index],
    title: details.topics[index],
    speakers: details.speakers[index],
  }))
  const dates = details.dates.toSorted()
  const start = dates[0]
  const end = dates[dates.length - 1]
  const dateLabel = new Intl.DateTimeFormat('es-PE', { dateStyle: 'long', timeZone: 'UTC' })
    .formatRange(new Date(start), new Date(end))
  return { sessions, start, end, dateLabel }
}
