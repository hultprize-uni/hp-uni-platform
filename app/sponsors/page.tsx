import type { CSSProperties } from 'react'
import type { Metadata } from 'next'
import Image from 'next/image'
import { connection } from 'next/server'
import { ArrowDown, ArrowRight, Download, Trophy } from 'lucide-react'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { SponsorContact } from '@/components/sponsors/sponsor-contact'
import { SponsorLevels } from '@/components/sponsors/sponsor-levels'
import { SponsorFigures } from '@/components/sponsors/sponsor-figures'
import { SponsorShowcase } from '@/components/sponsors/sponsor-showcase'
import { getRegistrationHref, httpsUrl } from '@/lib/public-content'
import { getBootcampDetails, getContactInfo, getHomeContent, listOrganizers, listPartners } from '@/lib/queries/public'
import { sponsorPricesPublished } from '@/lib/sponsorship'

export const metadata: Metadata = {
  title: 'Sponsors | Hult Prize at UNI',
  description: 'Patrocina a los estudiantes de la UNI que construyen emprendimientos de impacto en Hult Prize 2027. Conoce los niveles y conversa con el equipo.',
}

const TITLE = 'Las empresas que apuestan por las ideas de la UNI'

export default async function SponsorsPage() {
  await connection()
  const [home, partners, { details }, { email }, organizers] = await Promise.all([
    getHomeContent(),
    listPartners(),
    getBootcampDetails(),
    getContactInfo(),
    listOrganizers(),
  ])
  const registrationHref = getRegistrationHref(home)
  const brochure = httpsUrl(process.env.NEXT_PUBLIC_SPONSOR_BROCHURE_URL)

  return (
    <>
      <SiteHeader registrationHref={registrationHref} registrationLabel={home?.headerCtaLabel} />
      <a href="#contenido" className="skip-link">Saltar al contenido</a>
      <main id="contenido" tabIndex={-1} className="pt-16">
        <section aria-labelledby="sponsors-titulo" className="mx-auto grid max-w-7xl items-center gap-12 px-5 pb-14 pt-12 sm:px-8 sm:pt-16 lg:grid-cols-[1fr_1.05fr] lg:gap-16 lg:pb-20 lg:pt-20">
          <div>
            <h1 id="sponsors-titulo" className="text-balance text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-6xl">
              {TITLE.split(' ').map((word, index) => (
                <span key={index}>{index > 0 && ' '}<span className="sponsor-word" style={{ '--i': index } as CSSProperties}>{word}</span></span>
              ))}
            </h1>
            <p className="mt-5 max-w-lg text-pretty text-lg leading-relaxed text-white/75">
              Patrocina a estudiantes que convierten un problema real en un emprendimiento de impacto, rumbo al Hult Prize global.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <a href="#conversemos" className="inline-flex min-h-14 items-center justify-center gap-2 rounded-md bg-brand-pink px-7 text-lg font-semibold text-brand-ink transition-colors hover:bg-brand-pink-2">
                Quiero ser sponsor <ArrowRight aria-hidden="true" className="size-5" />
              </a>
              {brochure ? (
                <a href={brochure} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-14 items-center justify-center gap-2 rounded-md border border-white/20 bg-[#292540] px-7 text-lg font-medium text-white transition-colors hover:border-white/45">
                  Descargar brochure <Download aria-hidden="true" className="size-5" />
                  <span className="sr-only"> (abre en una pestaña nueva)</span>
                </a>
              ) : (
                <a href="#niveles" className="inline-flex min-h-14 items-center justify-center gap-2 rounded-md border border-white/20 bg-[#292540] px-7 text-lg font-medium text-white transition-colors hover:border-white/45">
                  Ver los niveles <ArrowDown aria-hidden="true" className="size-5" />
                </a>
              )}
            </div>
          </div>
          <div className="sponsor-hero-photo relative mb-5 mr-5 sm:mb-8 sm:mr-8">
            <div aria-hidden="true" className="sponsor-slab sponsor-gradient absolute inset-0 rounded-md" />
            <div className="relative aspect-[4/3] overflow-hidden rounded-md">
              <Image src="/fotos/hero-1.webp" alt="Participantes de Hult Prize at UNI reunidos en el escenario junto a las letras de la UNI" fill preload sizes="(max-width: 1023px) 95vw, 50vw" className="object-cover" />
            </div>
            <p className="absolute bottom-4 left-4 flex items-center gap-2 rounded-md bg-brand-ink px-4 py-2.5 text-sm font-semibold text-white">
              <Trophy aria-hidden="true" className="size-4 text-brand-yellow" /> Premio global de US$ 1 millón
            </p>
          </div>
        </section>
        <SponsorShowcase partners={partners} />
        <SponsorFigures sessions={details.sessions.length} />
        <SponsorLevels email={email ?? ''} showPrices={sponsorPricesPublished()} />
        <SponsorContact email={email} organizers={organizers} />
      </main>
      {/* La página se dirige a empresas: el cierre es el contacto y no la inscripción de equipos. */}
      <SiteFooter showCta={false} />
    </>
  )
}
