import { z } from 'zod'
import { BOOTCAMP_SESSIONS } from '../competition-program.ts'

export const bootcampDetailsSchema = z.object({
  lumaUrl: z.string().trim().max(500).refine(value => {
    if (!value) return true
    const url = URL.parse(value)
    return url?.protocol === 'https:' &&
      ['luma.com', 'lu.ma', 'www.luma.com', 'www.lu.ma'].includes(url.hostname) &&
      !url.username && !url.password && !url.port && url.pathname !== '/'
  }),
  speakers: z.array(z.string().trim().max(200)).length(BOOTCAMP_SESSIONS.length),
})

export const emptyBootcampDetails = {
  lumaUrl: '',
  speakers: BOOTCAMP_SESSIONS.map(() => ''),
}
