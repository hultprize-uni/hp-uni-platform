'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRef, useState, type CSSProperties } from 'react'
import { X } from 'lucide-react'
import { SectionHeading } from '@/components/section-heading'
import { publicImageSource } from '@/lib/cms/image-source'
import type { TimelineEventView } from '@/lib/queries/public'

// Las fechas del CMS se guardan como fechas ISO en UTC.
const dateFormat = new Intl.DateTimeFormat('es-PE', { dateStyle: 'long', timeZone: 'UTC' })

// Con más hitos, las columnas quedan demasiado estrechas y la línea pasa a ser vertical.
const MAX_STEPS_IN_ROW = 5

// Fotografías de respaldo para los hitos sin foto propia. Se asignan contando desde el último hito,
// de modo que la final conserve siempre la misma.
const STEP_PHOTOS = ['/fotos/DSC05444.webp', '/fotos/proyecto-2.webp', '/fotos/proyecto-4.webp', '/fotos/DSC05686.webp']

function eventDates(event: TimelineEventView) {
  const start = new Date(event.date)
  const end = event.endDate ? new Date(event.endDate) : start
  return dateFormat.formatRange(start, end)
}

type Copy = { heading: string; scheduleCta: string; bootcampCta: string }

/** Con `detailed` muestra las descripciones completas y omite los textos de la landing. */
export function StagesSection({ events, detailed = false, copy }: {
  events: TimelineEventView[]
} & ({ detailed: true; copy?: undefined } | { detailed?: false; copy: Copy })) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [selected, setSelected] = useState<TimelineEventView | null>(null)
  const firstBootcamp = events.find(event => event.isBootcamp)
  const inRow = events.length <= MAX_STEPS_IN_ROW

  function showEvent(event: TimelineEventView) {
    setSelected(event)
    dialog.current?.showModal()
  }

  return (
    <section id={detailed ? 'hitos-programa' : 'cronograma'} className="scroll-mt-20 bg-brand-navy/25 py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading title={copy?.heading ?? 'Hitos del programa'} />
        {events.length > 0 ? (
          <ol
            className={`journey-track relative mt-10 grid ${inRow ? 'journey-row lg:auto-cols-fr lg:grid-flow-col' : ''}`}
            style={{ '--steps': events.length } as CSSProperties}
          >
            {events.map((event, index) => {
              const photo = publicImageSource(event.photoUrl) ?? STEP_PHOTOS.at((index - events.length) % STEP_PHOTOS.length)!
              return (
              <li
                key={event.id}
                id={!detailed && event.id === firstBootcamp?.id ? 'bootcamp' : undefined}
                className="journey-step group relative flex min-w-0 scroll-mt-24 flex-col items-center text-center lg:px-3"
              >
                <span className="journey-node relative z-10 flex size-11 items-center justify-center rounded-full border-2 border-brand-pink bg-[#1b1822] text-base font-bold tabular-nums text-white transition-colors group-focus-within:bg-brand-pink group-focus-within:text-brand-ink group-hover:bg-brand-pink group-hover:text-brand-ink" aria-hidden="true">{index + 1}</span>
                <p className="mt-4 text-sm font-medium text-brand-pink-3">{eventDates(event)}</p>
                <div className="photo-reveal relative mt-4 aspect-[16/10] w-full max-w-sm overflow-hidden rounded-md border border-white/10 bg-brand-ink transition-colors group-focus-within:border-brand-pink group-hover:border-brand-pink">
                  <Image src={photo} unoptimized={!photo.startsWith('/')} alt="" fill sizes="(max-width: 1023px) 384px, 33vw" className="object-cover" />
                </div>
                <h3 className="mt-5 max-w-sm text-balance break-words text-xl font-semibold text-white transition-colors group-focus-within:text-brand-pink-3 group-hover:text-brand-pink-3">{event.title}</h3>
                {detailed ? (
                  <p className="mt-3 max-w-sm whitespace-pre-line break-words text-pretty text-sm leading-relaxed text-white/65">{event.description}</p>
                ) : (
                  <button
                    type="button"
                    onClick={() => showEvent(event)}
                    aria-label={`Ver detalles: ${event.title}`}
                    className="mt-3 min-h-11 text-sm font-medium text-brand-pink-3 hover:text-white"
                  >
                    Ver detalles
                  </button>
                )}
              </li>
              )
            })}
          </ol>
        ) : (
          <p className="mt-6 text-center text-white/65">Todavía no hay hitos publicados.</p>
        )}
        {copy && (
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Link href="/cronograma" className="inline-flex min-h-12 items-center rounded-md border border-white/25 px-5 text-sm font-medium text-white hover:bg-white/5">
              {copy.scheduleCta}
            </Link>
            <Link href="/bootcamp" className="inline-flex min-h-12 items-center rounded-md border border-brand-pink/60 px-5 text-sm font-medium text-white hover:bg-brand-pink/15">
              {copy.bootcampCta}
            </Link>
          </div>
        )}
        {!detailed && (
          <dialog ref={dialog} aria-labelledby="event-title" className="m-auto w-[calc(100%-2.5rem)] max-w-lg rounded-lg border border-white/20 bg-[#201d2e] p-7 text-white backdrop:bg-black/70">
            <div className="flex items-start justify-between gap-4">
              <h2 id="event-title" className="min-w-0 break-words text-2xl font-semibold">{selected?.title}</h2>
              <button type="button" onClick={() => dialog.current?.close()} aria-label="Cerrar detalles del evento" className="flex size-11 shrink-0 items-center justify-center rounded border border-white/20">
                <X className="size-5" />
              </button>
            </div>
            {selected && (
              <>
                <p className="mt-4 text-sm text-brand-pink-3">{eventDates(selected)}</p>
                <p className="mt-4 whitespace-pre-line break-words leading-relaxed text-white/75">{selected.description}</p>
              </>
            )}
          </dialog>
        )}
      </div>
    </section>
  )
}
