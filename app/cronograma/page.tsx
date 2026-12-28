import type { Metadata } from 'next'
import Link from 'next/link'
import { connection } from 'next/server'
import { SiteHeader } from '@/components/site-header'
import { StagesSection } from '@/components/stages-section'
import { SiteFooter } from '@/components/site-footer'
import { ProgramNavigation } from '@/components/program-navigation'
import { formatProgramDate } from '@/lib/competition-program'
import { getBootcampMilestones, getBootcampProgram } from '@/lib/cms/bootcamp'
import { getRegistrationHref } from '@/lib/public-content'
import { getBootcampDetails, getHomeContent, getLandingEditorial, listAdditionalTimelineEvents } from '@/lib/queries/public'

export const metadata: Metadata = { title: 'Cronograma 2027 | Hult Prize at UNI' }

export default async function SchedulePage() {
  await connection()
  const [home, { details }, { content }] = await Promise.all([getHomeContent(), getBootcampDetails(), getLandingEditorial()])
  const program = getBootcampProgram(details)
  const events = await listAdditionalTimelineEvents(program.sessions)
  const registrationHref = getRegistrationHref(home)

  return (
    <>
      <SiteHeader registrationHref={registrationHref} registrationLabel={home?.headerCtaLabel} />
      <a href="#contenido" className="skip-link">Saltar al contenido</a>
      <main id="contenido" tabIndex={-1} className="pb-16 pt-28 sm:pt-32">
        <div className="mx-auto max-w-5xl px-5 sm:px-8">
          <ProgramNavigation current="/cronograma" />
          <h1 className="mt-8 text-balance text-center text-4xl font-bold tracking-tight text-white sm:text-6xl">Cronograma 2027.</h1>
        </div>
        <div className="mt-8">
          <StagesSection events={[...getBootcampMilestones(program, content.bootcampMilestone[0]), ...events]} detailed />
        </div>
        <section id="bootcamp" aria-labelledby="bootcamp-heading" className="mx-auto mt-12 max-w-5xl scroll-mt-24 px-5 text-center sm:px-8">
          <p className="text-sm font-semibold text-brand-pink-3">{program.dateLabel}</p>
          <h2 id="bootcamp-heading" className="mt-2 text-2xl font-semibold text-white sm:text-3xl">Bootcamp de emprendimiento</h2>
          <ol className="mt-5 grid gap-x-8 text-left sm:grid-cols-2">
            {program.sessions.map(session => (
              <li key={session.id} className="grid grid-cols-[4.25rem_minmax(0,1fr)] gap-3 border-t border-white/15 py-3 text-sm">
                <time dateTime={session.date} className="font-semibold text-brand-cyan">{formatProgramDate(session.date)}</time>
                <span className="text-white/85">{session.title}</span>
              </li>
            ))}
          </ol>
          <Link href="/bootcamp" className="mt-6 inline-flex min-h-12 items-center rounded-md border border-brand-pink/60 px-5 text-sm font-semibold text-white hover:bg-brand-pink/15">
            Ver ponentes e inscripción al Bootcamp
          </Link>
        </section>
      </main>
      <SiteFooter registrationHref={registrationHref} heading={home?.footerHeading} registrationLabel={home?.footerCtaLabel} />
    </>
  )
}
