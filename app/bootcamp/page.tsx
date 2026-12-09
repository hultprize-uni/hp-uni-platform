import type { Metadata } from 'next'
import Image from 'next/image'
import { connection } from 'next/server'
import { ArrowUpRight } from 'lucide-react'
import { ProgramNavigation } from '@/components/program-navigation'
import { ProgramRows } from '@/components/program-rows'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { getBootcampProgram } from '@/lib/cms/bootcamp'
import { getRegistrationHref } from '@/lib/public-content'
import { getBootcampDetails, getHomeContent } from '@/lib/queries/public'

export const metadata: Metadata = {
  title: 'Bootcamp de emprendimiento 2027 | Hult Prize at UNI',
  description: 'Fechas, temas, ponentes e inscripción a los ocho webinars del Bootcamp Hult Prize at UNI.',
}

const bootcampBlocks = [
  {
    id: 'detecta',
    title: 'Detecta el problema',
    description: 'Observa el problema de cerca antes de decidir qué resolver.',
    start: 0,
    end: 3,
    image: '/fotos/ediciones/utpl-2017-proyecto.webp',
    alt: 'Un equipo universitario presenta su propuesta en Hult Prize UTPL',
    photoId: '39175630372',
    year: 2017,
  },
  {
    id: 'valida',
    title: 'Valida tu solución',
    description: 'Pon a prueba tu idea y decide cómo llevarla a la práctica.',
    start: 3,
    end: 6,
    image: '/fotos/ediciones/utpl-2019-estudiantes.webp',
    alt: 'Cuatro estudiantes participan en Hult Prize UTPL',
    photoId: '49242614428',
    year: 2019,
  },
  {
    id: 'pitch',
    title: 'Prepara tu pitch',
    description: 'Explica el impacto de tu proyecto y ensaya cómo presentarlo.',
    start: 6,
    end: 8,
    image: '/fotos/ediciones/utpl-2017-pitch.webp',
    alt: 'Un participante presenta su idea junto al banner de Hult Prize UTPL',
    photoId: '39175626722',
    year: 2017,
  },
] as const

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
  const registrationHref = getRegistrationHref(home)

  return (
    <>
      <SiteHeader registrationHref={registrationHref} />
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
              <div aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-[#201521] via-transparent to-transparent lg:bg-linear-to-r lg:from-[#201521] lg:via-[#201521]/35 lg:to-transparent" />
            </div>
            <div className="relative z-10 -mt-6 max-w-xl px-5 pb-8 pt-4 sm:px-9 lg:mt-0 lg:py-15 xl:px-14">
              <p className="font-semibold text-brand-cyan">{program.dateLabel}</p>
              <h1 className="mt-3 text-balance text-4xl font-bold leading-[1.03] tracking-tight text-white sm:text-6xl">
                Bootcamp de emprendimiento
              </h1>
              <p className="mt-5 max-w-md leading-relaxed text-white/85">
                Ocho webinars para identificar un problema, validar tu solución y preparar la presentación de tu proyecto.
              </p>
              <div className="mt-6">
                {details.lumaUrl ? (
                  <a href={details.lumaUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center gap-2 bg-brand-pink px-5 py-2 font-semibold text-brand-ink hover:bg-brand-pink-2">
                    Inscribirme en Luma <ArrowUpRight size={18} aria-hidden="true" />
                    <span className="sr-only"> (abre en una pestaña nueva)</span>
                  </a>
                ) : (
                  <p className="border-l-2 border-brand-pink pl-4 text-sm text-white/80">
                    El enlace de inscripción en Luma se publicará próximamente.
                  </p>
                )}
              </div>
            </div>
          </div>
          <figcaption className="mt-2">
            <PhotoCredit photoId="49243082981" year={2019} />
          </figcaption>
        </figure>
        <section aria-labelledby="webinars-heading" className="mt-12 sm:mt-16">
          <h2 id="webinars-heading" className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Programa de webinars</h2>
          {bootcampBlocks.map(block => (
            <section key={block.id} aria-labelledby={`bootcamp-${block.id}`} className="mt-7 grid gap-6 border-t border-brand-pink/55 pt-6 sm:mt-10 sm:pt-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-10">
              <div>
                <figure>
                  <div className="relative aspect-[16/9] overflow-hidden bg-brand-ink">
                    <Image src={block.image} alt={block.alt} fill sizes="(max-width: 1023px) 95vw, 42vw" className="object-cover" />
                  </div>
                  <figcaption className="mt-2">
                    <PhotoCredit photoId={block.photoId} year={block.year} />
                  </figcaption>
                </figure>
              </div>
              <div className="min-w-0">
                <h3 id={`bootcamp-${block.id}`} className="text-2xl font-semibold tracking-tight text-brand-cyan sm:text-3xl">{block.title}</h3>
                <p className="mb-5 mt-2 text-sm leading-relaxed text-white/75">{block.description}</p>
                <ProgramRows
                  items={program.sessions.slice(block.start, block.end)}
                  speakers={details.speakers.slice(block.start, block.end)}
                  headingLevel={4}
                />
              </div>
            </section>
          ))}
        </section>
      </main>
      <SiteFooter registrationHref={registrationHref} />
    </>
  )
}
