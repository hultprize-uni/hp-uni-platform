'use client'

import Image from 'next/image'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { CalendarDays, Clock, MapPin } from 'lucide-react'
import { publicImageSource } from '@/lib/cms/image-source'
import type { ProgramSession } from '@/lib/cms/bootcamp'
import { formatProgramDate } from '@/lib/competition-program'

type AgendaModule = {
  id: ProgramSession['module']
  title: string
  description: string
  sessions: ProgramSession[]
}

const dayFormat = new Intl.DateTimeFormat('es-PE', { day: 'numeric', timeZone: 'UTC' })
const weekdayFormat = new Intl.DateTimeFormat('es-PE', { weekday: 'long', timeZone: 'UTC' })
const monthFormat = new Intl.DateTimeFormat('es-PE', { month: 'long', timeZone: 'UTC' })

/** Progreso del recorrido (0 a 1) de la linea vertical segun el punto medio de la ventana. */
function railProgress(top: number, height: number, viewportHeight: number) {
  if (height <= 0) return 0
  return Math.min(1, Math.max(0, (viewportHeight * 0.55 - top) / height))
}

function SessionVisual({ session, number }: { session: ProgramSession; number: number }) {
  const photo = publicImageSource(session.speakerPhoto)
  if (photo) {
    return (
      <Image
        src={photo}
        alt={session.speakers ? `Retrato de ${session.speakers}` : ''}
        fill
        unoptimized={!photo.startsWith('/')}
        sizes="(max-width: 767px) 100vw, 20rem"
        className="object-cover object-[center_25%]"
      />
    )
  }
  // Sin fotografía del ponente, cada sesión muestra un cartel propio con su número y el color de su módulo.
  return (
    <div aria-hidden="true" data-module={session.module} className="bootcamp-poster absolute inset-0 overflow-hidden">
      <span className="bootcamp-poster-number">{number}</span>
    </div>
  )
}

export function BootcampAgenda({ modules, nextSessionId }: { modules: AgendaModule[]; nextSessionId: string | null }) {
  const timelineRef = useRef<HTMLDivElement>(null)
  const sessions = modules.flatMap(module => module.sessions)
  const [activeId, setActiveId] = useState<string | null>(nextSessionId)

  useEffect(() => {
    const timeline = timelineRef.current
    if (!timeline) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      timeline.style.setProperty('--rail', '1')
      return
    }

    // El atributo "ready" activa el estado oculto solo cuando el script corre, para no ocultar contenido sin JS.
    timeline.dataset.ready = 'true'

    const cards = Array.from(timeline.querySelectorAll<HTMLElement>('[data-card]'))
    const observer = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          // Una tarjeta que ya quedo por encima de la ventana tambien se revela: ocurre al entrar con un ancla.
          if (entry.isIntersecting || entry.boundingClientRect.top < 0) {
            entry.target.setAttribute('data-in', 'true')
            observer.unobserve(entry.target)
          }
        }
      },
      // El borde superior de la tarjeta cruza el 80% de la altura de la ventana.
      { rootMargin: '0px 0px -20% 0px', threshold: 0 },
    )
    cards.forEach(card => observer.observe(card))

    let frame = 0
    const update = () => {
      frame = 0
      const rect = timeline.getBoundingClientRect()
      timeline.style.setProperty('--rail', String(railProgress(rect.top, rect.height, window.innerHeight)))

      const middle = window.innerHeight * 0.55
      let best: { id: string; distance: number } | null = null
      for (const card of cards) {
        const box = card.getBoundingClientRect()
        const distance = Math.abs(box.top + box.height / 2 - middle)
        if (!best || distance < best.distance) best = { id: card.dataset.id ?? '', distance }
      }
      if (best) setActiveId(best.id)
    }
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [])

  if (sessions.length === 0) {
    return (
      <section id="agenda" className="mt-12 scroll-mt-24 sm:mt-16">
        <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">Agenda del Bootcamp</h2>
        <p className="mt-3 text-white/75">Las sesiones se anunciarán próximamente.</p>
      </section>
    )
  }

  return (
    <section id="agenda" aria-labelledby="agenda-titulo" className="mt-14 scroll-mt-24 sm:mt-20">
      <h2 id="agenda-titulo" className="text-3xl font-bold tracking-tight text-white sm:text-5xl">Agenda del Bootcamp</h2>

      <div ref={timelineRef} className="bootcamp-timeline relative mt-10 space-y-14 sm:space-y-20" style={{ '--rail': 0 } as CSSProperties}>
        <span aria-hidden="true" className="bootcamp-rail absolute bottom-0 top-0 w-0.5 bg-white/15" />
        <span aria-hidden="true" className="bootcamp-rail bootcamp-rail-fill absolute bottom-0 top-0 w-0.5" />

        {modules.filter(module => module.sessions.length > 0).map(module => (
          <section key={module.id} aria-labelledby={`modulo-${module.id}`} className="bootcamp-lane">
            <h3 id={`modulo-${module.id}`} className="text-balance text-2xl font-bold tracking-tight text-white sm:text-3xl">{module.title}</h3>
            <p className="mt-2 max-w-xl text-pretty leading-relaxed text-white/75">{module.description}</p>

            <ol className="mt-7 space-y-6 sm:space-y-8">
              {module.sessions.map(session => {
                const index = sessions.indexOf(session)
                const reversed = index % 2 === 1
                const next = session.id === nextSessionId
                const date = new Date(session.date)
                const time = [session.startTime, session.endTime].filter(Boolean).join(' a ')

                return (
                  <li key={session.id} id={`sesion-${session.id}`} className="relative scroll-mt-24">
                    <div aria-hidden="true" className="bootcamp-date hidden lg:block">
                      <p className="sticky top-28 pt-5 text-right">
                        <span className="block text-6xl font-bold leading-none tracking-tight tabular-nums text-white">{dayFormat.format(date)}</span>
                        <span className="mt-2 block text-sm leading-tight text-white/75">{weekdayFormat.format(date)}<br />{monthFormat.format(date)}</span>
                      </p>
                    </div>
                    <span
                      aria-hidden="true"
                      data-active={session.id === activeId || undefined}
                      data-next={next || undefined}
                      className="bootcamp-node absolute top-8 size-3.5 rounded-full border-2 border-brand-ink bg-[#6b6b6b]"
                    />
                    <article
                      data-card
                      data-id={session.id}
                      data-side={reversed ? 'right' : 'left'}
                      className={`bootcamp-card grid min-w-0 overflow-hidden rounded-md border bg-[#201d2e] ${next ? 'border-brand-pink' : 'border-white/12'} ${reversed ? 'md:grid-cols-[minmax(0,1fr)_minmax(0,18rem)]' : 'md:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]'}`}
                    >
                      <div className={`bootcamp-photo relative aspect-[16/9] overflow-hidden md:aspect-auto md:min-h-80 ${reversed ? 'md:order-last' : ''}`}>
                        <SessionVisual session={session} number={index + 1} />
                      </div>
                      <div className="flex min-w-0 flex-col p-5 sm:p-8">
                        <p className="flex flex-wrap items-center gap-x-3 gap-y-2 font-semibold text-brand-pink-3">
                          {session.label}
                          {next && <span className="rounded-full bg-brand-pink px-3 py-0.5 text-sm text-brand-ink">Próxima sesión</span>}
                        </p>
                        <h4 className="mt-2 text-balance text-2xl font-bold leading-tight tracking-tight text-white sm:text-3xl">{session.title}</h4>
                        {session.description && (
                          <p className="bootcamp-step mt-3 max-w-prose whitespace-pre-line text-pretty leading-relaxed text-white/80" style={{ '--i': 0 } as CSSProperties}>{session.description}</p>
                        )}
                        <ul className="bootcamp-step mt-5 flex flex-wrap gap-2 text-sm font-medium text-white" style={{ '--i': 1 } as CSSProperties}>
                          <li className="bootcamp-chip lg:sr-only">
                            <CalendarDays aria-hidden="true" className="size-4 text-brand-pink-3" />
                            <time dateTime={session.date}>{weekdayFormat.format(date)} {formatProgramDate(session.date)}</time>
                          </li>
                          {time && <li className="bootcamp-chip"><Clock aria-hidden="true" className="size-4 text-brand-pink-3" />{time}</li>}
                          {session.place && <li className="bootcamp-chip"><MapPin aria-hidden="true" className="size-4 text-brand-pink-3" />{session.place}</li>}
                        </ul>
                        <div className="bootcamp-step mt-auto pt-6" style={{ '--i': 2 } as CSSProperties}>
                          <div className="border-t border-white/15 pt-5">
                            {session.speakers ? (
                              <>
                                <p className="whitespace-pre-line wrap-break-word text-lg font-semibold text-white">{session.speakers}</p>
                                {session.speakerRole && <p className="mt-0.5 text-brand-pink-3">{session.speakerRole}</p>}
                                {session.speakerBio && <p className="mt-2 max-w-prose whitespace-pre-line text-pretty text-sm leading-relaxed text-white/75">{session.speakerBio}</p>}
                              </>
                            ) : (
                              <p className="text-white/70">Ponente por confirmar</p>
                            )}
                          </div>
                        </div>
                      </div>
                    </article>
                  </li>
                )
              })}
            </ol>
          </section>
        ))}
      </div>
    </section>
  )
}
