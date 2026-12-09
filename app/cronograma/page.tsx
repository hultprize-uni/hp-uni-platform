import type { Metadata } from 'next'
import Link from 'next/link'
import { connection } from 'next/server'
import { SiteHeader } from '@/components/site-header'
import { StagesSection } from '@/components/stages-section'
import { SiteFooter } from '@/components/site-footer'
import { ProgramNavigation } from '@/components/program-navigation'
import { ProgramRows } from '@/components/program-rows'
import { FINAL_STAGES, formatProgramDate } from '@/lib/competition-program'
import { getBootcampProgram } from '@/lib/cms/bootcamp'
import { getRegistrationHref } from '@/lib/public-content'
import { getBootcampDetails, getHomeContent, listAdditionalTimelineEvents } from '@/lib/queries/public'

export const metadata: Metadata = { title: 'Cronograma 2027 | Hult Prize at UNI' }

export default async function SchedulePage() {
  await connection()
  const [home, { details }] = await Promise.all([getHomeContent(), getBootcampDetails()])
  const program = getBootcampProgram(details)
  const events = await listAdditionalTimelineEvents(program.sessions)
  const registrationHref = getRegistrationHref(home)

  return (
    <>
      <SiteHeader registrationHref={registrationHref} />
      <a href="#contenido" className="skip-link">Saltar al contenido</a>
      <main id="contenido" tabIndex={-1} className="mx-auto max-w-5xl px-5 pb-16 pt-28 sm:px-8 sm:pt-32">
        <ProgramNavigation current="/cronograma" />
        <h1 className="mt-8 text-4xl font-bold tracking-tight text-white sm:text-6xl">Cronograma 2027</h1>
        <section id="bootcamp" aria-labelledby="bootcamp-heading" className="mt-10 scroll-mt-24 border-y border-white/20 py-6">
          <p className="text-sm font-semibold text-brand-pink-3">
            {program.dateLabel}
          </p>
          <h2 id="bootcamp-heading" className="mt-2 text-2xl font-semibold text-white sm:text-3xl">Bootcamp de emprendimiento</h2>
          <ol className="mt-5 grid gap-x-8 sm:grid-cols-2">
            {program.sessions.map(session => (
              <li key={session.label} className="grid grid-cols-[4.25rem_minmax(0,1fr)] gap-3 border-t border-white/15 py-3 text-sm">
                <time dateTime={session.date} className="font-semibold text-brand-cyan">{formatProgramDate(session.date)}</time>
                <span className="text-white/85">{session.title}</span>
              </li>
            ))}
          </ol>
          <Link href="/bootcamp" className="mt-5 inline-flex min-h-11 items-center border border-brand-pink/60 px-5 text-sm font-semibold text-white hover:bg-brand-pink/15">
            Ver ponentes e inscripción al Bootcamp
          </Link>
        </section>
        <section aria-labelledby="final-heading" className="mt-10">
          <h2 id="final-heading" className="mb-5 text-2xl font-semibold text-white sm:text-3xl">Fase final</h2>
          <ProgramRows items={FINAL_STAGES} />
        </section>
        {events.length > 0 && <StagesSection events={events} detailed />}
      </main>
      <SiteFooter registrationHref={registrationHref} />
    </>
  )
}
