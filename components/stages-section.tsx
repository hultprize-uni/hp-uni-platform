'use client'

import Link from 'next/link'
import { useRef, useState } from 'react'
import { X } from 'lucide-react'
import { SectionHeading } from '@/components/section-heading'
import type { TimelineEventView } from '@/lib/queries/public'

// CMS calendar dates are stored as UTC ISO dates.
const dateFormat = new Intl.DateTimeFormat('es-PE', { dateStyle: 'long', timeZone: 'UTC' })

function eventDates(event: TimelineEventView) {
  const start = new Date(event.date)
  const end = event.endDate ? new Date(event.endDate) : start
  return dateFormat.formatRange(start, end)
}

export function StagesSection({ events, detailed = false }: {
  events: TimelineEventView[]
  detailed?: boolean
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [selected, setSelected] = useState<TimelineEventView | null>(null)
  const firstBootcamp = events.find(event => event.isBootcamp)

  function showEvent(event: TimelineEventView) {
    setSelected(event)
    dialog.current?.showModal()
  }

  return (
    <section id={detailed ? 'hitos-programa' : 'cronograma'} className="scroll-mt-20 bg-brand-navy/25 py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading title={detailed ? 'Hitos del programa' : 'Tu camino a la final.'} />
        {events.length > 0 ? (
          <ol className="journey-track relative mt-8 grid gap-8 border-l border-white/20 pl-6 md:grid-cols-2 md:border-l-0 md:pl-0 xl:grid-cols-4">
            {events.map(event => (
              <li
                key={event.id}
                id={!detailed && event.id === firstBootcamp?.id ? 'bootcamp' : undefined}
                className="interactive-card stage-card relative min-w-0 scroll-mt-24 text-center md:border-t md:border-white/20 md:pt-7"
              >
                <span className="absolute -left-[29px] top-1 size-2.5 rounded-full bg-brand-pink md:-top-1.5 md:left-0" aria-hidden="true" />
                <p className="text-sm font-medium text-brand-pink-3">{eventDates(event)}</p>
                <h3 className="mt-3 text-xl font-semibold text-white">{event.title}</h3>
                {event.isBootcamp && <p className="mt-1 text-sm text-white/65">Bootcamp</p>}
                {detailed ? (
                  <p className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-white/65">{event.description}</p>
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
            ))}
          </ol>
        ) : (
          <p className="mt-6 text-center text-white/65">Todavía no hay otros hitos publicados.</p>
        )}
        {!detailed && (
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Link href="/cronograma" className="inline-flex min-h-12 items-center border border-white/25 px-5 text-sm font-medium text-white hover:bg-white/5">
              Ver cronograma completo
            </Link>
            <Link href="/bootcamp" className="inline-flex min-h-12 items-center border border-brand-pink/60 px-5 text-sm font-medium text-white hover:bg-brand-pink/15">
              Ver Bootcamp
            </Link>
          </div>
        )}
        {!detailed && (
          <dialog ref={dialog} aria-labelledby="event-title" className="m-auto w-[calc(100%-2.5rem)] max-w-lg border border-white/20 bg-[#201d2e] p-7 text-white backdrop:bg-black/70">
            <div className="flex items-start justify-between gap-4">
              <h2 id="event-title" className="min-w-0 break-words text-2xl font-semibold">{selected?.title}</h2>
              <button type="button" onClick={() => dialog.current?.close()} aria-label="Cerrar detalles del evento" className="flex size-11 shrink-0 items-center justify-center border border-white/20">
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
