import type { Metadata } from 'next'
import Link from 'next/link'
import { connection } from 'next/server'
import { SiteHeader } from '@/components/site-header'
import { StagesSection } from '@/components/stages-section'
import { SiteFooter } from '@/components/site-footer'
import { getRegistrationHref } from '@/lib/public-content'
import { getHomeContent, listTimelineEvents } from '@/lib/queries/public'

export const metadata: Metadata = { title: 'Cronograma 2027 | Hult Prize at UNI' }

export default async function SchedulePage() {
  await connection()
  const [home, events] = await Promise.all([getHomeContent(), listTimelineEvents()])
  const registrationHref = getRegistrationHref(home)

  return (
    <>
      <SiteHeader registrationHref={registrationHref} />
      <a href="#contenido" className="skip-link">Saltar al contenido</a>
      <main id="contenido" tabIndex={-1} className="pt-28 sm:pt-32">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <Link href="/#inicio" className="inline-flex min-h-11 items-center text-sm text-white/65 hover:text-white">← Volver al inicio</Link>
          <h1 className="mt-6 text-4xl font-bold tracking-tight text-white sm:text-6xl">Cronograma 2027.</h1>
        </div>
        <StagesSection events={events} detailed />
      </main>
      <SiteFooter registrationHref={registrationHref} />
    </>
  )
}
