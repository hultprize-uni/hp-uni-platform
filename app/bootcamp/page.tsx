import type { Metadata } from 'next'
import Image from 'next/image'
import { connection } from 'next/server'
import { ArrowDown, ArrowUpRight } from 'lucide-react'
import { BootcampAgenda } from '@/components/bootcamp-agenda'
import { ProgramNavigation } from '@/components/program-navigation'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { BOOTCAMP_MODULES, getBootcampProgram, getNextSession } from '@/lib/cms/bootcamp'
import { formatProgramDate } from '@/lib/competition-program'
import { getRegistrationHref } from '@/lib/public-content'
import { getBootcampDetails, getHomeContent } from '@/lib/queries/public'

export const metadata: Metadata = {
  title: 'Bootcamp de emprendimiento 2027 | Hult Prize at UNI',
  description: 'Fechas, temas, ponentes e inscripción al Bootcamp Hult Prize at UNI.',
}

const MODULE_DESCRIPTIONS = {
  detecta: 'Observa el problema de cerca antes de decidir qué resolver.',
  valida: 'Pon a prueba tu idea y decide cómo llevarla a la práctica.',
  pitch: 'Explica el impacto de tu proyecto y ensaya cómo presentarlo.',
} as const

function PhotoCredit({ photoId, year }: { photoId: string; year: number }) {
  return (
    <span className="text-xs leading-relaxed text-white/65">
      <a href={`https://www.flickr.com/photo.gne?id=${photoId}`} className="underline decoration-white/35 underline-offset-2 hover:text-white">
        Hult Prize UTPL {year} · Dirección de Comunicación UTPL
      </a>
      {' · '}
      <a href="https://creativecommons.org/licenses/by-nc-sa/2.0/" className="underline decoration-white/35 underline-offset-2 hover:text-white">
        CC BY-NC-SA 2.0
      </a>
    </span>
  )
}

export default async function BootcampPage() {
  await connection()
  const [home, { details }] = await Promise.all([getHomeContent(), getBootcampDetails()])
  const program = getBootcampProgram(details)
  const next = getNextSession(program.sessions)
  const registrationHref = getRegistrationHref(home)

  return (
    <>
      <SiteHeader registrationHref={registrationHref} registrationLabel={home?.headerCtaLabel} />
      <a href="#contenido" className="skip-link">Saltar al contenido</a>
      <main id="contenido" tabIndex={-1} className="mx-auto max-w-7xl px-5 pb-16 pt-24 sm:px-8 sm:pt-28">
        <ProgramNavigation current="/bootcamp" />
        <figure className="mt-5">
          <div className="relative isolate overflow-hidden bg-[#201521] lg:flex lg:min-h-112 lg:items-center">
            <div className="relative aspect-[16/9] w-full lg:absolute lg:inset-y-0 lg:right-0 lg:aspect-auto lg:w-[72%]">
              <Image
                src="/fotos/ediciones/utpl-2019-ideas.webp"
                alt="Un equipo universitario presenta en la final de Hult Prize UTPL"
                fill
                preload
                sizes="(max-width: 1023px) 100vw, 72vw"
                className="object-cover object-[center_42%]"
              />
              <div aria-hidden="true" className="absolute -inset-px bg-linear-to-t from-[#201521] via-transparent to-transparent lg:bg-linear-to-r lg:from-[#201521] lg:via-[#201521]/35 lg:to-transparent" />
            </div>
            <div className="relative z-10 -mt-6 max-w-xl px-5 pb-8 pt-4 sm:px-9 lg:mt-0 lg:py-15 xl:px-14">
              <p className="font-semibold text-brand-cyan">{program.dateLabel}</p>
              <h1 className="mt-3 text-balance text-4xl font-bold leading-[1.03] tracking-tight text-white sm:text-6xl">
                Bootcamp de emprendimiento
              </h1>
              <p className="mt-5 max-w-md text-pretty text-lg leading-relaxed text-white/85">
                {program.sessions.length > 1 ? `${program.sessions.length} sesiones` : 'Sesiones'} para llevar tu idea del problema al pitch.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                {details.lumaUrl && (
                  <a href={details.lumaUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-14 items-center gap-2 rounded-md bg-brand-pink px-6 py-2 text-lg font-semibold text-brand-ink transition-colors hover:bg-brand-pink-2">
                    Inscribirme en Luma <ArrowUpRight size={18} aria-hidden="true" />
                    <span className="sr-only"> (abre en una pestaña nueva)</span>
                  </a>
                )}
                <a href="#agenda" className="inline-flex min-h-14 items-center gap-2 rounded-md border border-white/35 bg-[#201521]/70 px-6 py-2 text-lg font-medium text-white transition-colors hover:bg-white/10">
                  Ver la agenda <ArrowDown size={18} aria-hidden="true" />
                </a>
              </div>
              {!details.lumaUrl && (
                <p className="mt-5 max-w-md text-sm leading-relaxed text-white/80">El enlace de inscripción en Luma se publicará próximamente.</p>
              )}
            </div>
          </div>
          {next && (
            <a href={`#sesion-${next.id}`} className="group flex flex-wrap items-center gap-x-6 gap-y-1 bg-brand-pink px-5 py-4 text-brand-ink transition-colors hover:bg-brand-pink-2 sm:px-9 xl:px-14">
              <span className="font-medium">Próxima sesión</span>
              <span className="text-lg font-bold">
                <time dateTime={next.date}>{formatProgramDate(next.date)}</time>{next.startTime && `, ${next.startTime}`}: {next.title}
              </span>
              <ArrowDown aria-hidden="true" className="ml-auto size-5 transition-transform group-hover:translate-y-0.5 max-sm:hidden" />
            </a>
          )}
          <figcaption className="mt-2">
            <PhotoCredit photoId="49243082981" year={2019} />
          </figcaption>
        </figure>
        <BootcampAgenda
          nextSessionId={next?.id ?? null}
          modules={BOOTCAMP_MODULES.map(({ id, title }) => ({
            id,
            title,
            description: MODULE_DESCRIPTIONS[id],
            sessions: program.sessions.filter(session => session.module === id),
          }))}
        />
      </main>
      <SiteFooter registrationHref={registrationHref} heading={home?.footerHeading} registrationLabel={home?.footerCtaLabel} />
    </>
  )
}
