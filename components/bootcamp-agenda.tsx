'use client'

import Image from 'next/image'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { formatProgramDate } from '@/lib/competition-program'

type AgendaSession = {
  id: string
  date: string
  label: string
  title: string
  description: string
  speakers: string
}

type AgendaBlock = {
  id: string
  title: string
  description: string
  image: string
  alt: string
  credit: ReactNode
  sessions: AgendaSession[]
}

/** Progreso del recorrido (0 a 1) de la linea vertical segun el punto medio de la ventana. */
function railProgress(top: number, height: number, viewportHeight: number) {
  if (height <= 0) return 0
  return Math.min(1, Math.max(0, (viewportHeight * 0.55 - top) / height))
}

export function BootcampAgenda({ blocks }: { blocks: AgendaBlock[] }) {
  const listRef = useRef<HTMLOListElement>(null)
  const [activeId, setActiveId] = useState<string | undefined>(blocks[0]?.sessions[0]?.id)

  const items = blocks.flatMap(block => block.sessions.map(session => ({ block, session })))

  useEffect(() => {
    const list = listRef.current
    if (!list) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (reduce) {
      list.style.setProperty('--rail', '1')
      return
    }

    // La clase "ready" activa el estado oculto solo cuando el script corre, para no ocultar contenido sin JS.
    list.dataset.ready = 'true'

    const cards = Array.from(list.querySelectorAll<HTMLElement>('[data-card]'))
    const observer = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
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
      const rect = list.getBoundingClientRect()
      list.style.setProperty('--rail', String(railProgress(rect.top, rect.height, window.innerHeight)))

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

  if (items.length === 0) {
    return (
      <section id="agenda" className="mt-12 scroll-mt-24 sm:mt-16">
        <h2 className="text-3xl font-semibold tracking-tight text-white">Agenda del Bootcamp</h2>
        <p className="mt-3 text-white/75">Las sesiones se anunciarán próximamente.</p>
      </section>
    )
  }

  return (
    <section id="agenda" aria-labelledby="webinars-heading" className="mt-12 scroll-mt-24 sm:mt-16">
      <h2 id="webinars-heading" className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Agenda del Bootcamp</h2>
      <p className="mt-2 text-sm leading-relaxed text-white/75 sm:text-base">Tres módulos para pasar del problema al pitch, sesión por sesión.</p>

      <ol ref={listRef} className="bootcamp-timeline relative mt-10" style={{ '--rail': 0 } as CSSProperties}>
        <span aria-hidden="true" className="bootcamp-rail absolute bottom-0 top-0 left-[0.9rem] w-0.5 bg-white/15 md:left-1/2 md:-translate-x-1/2" />
        <span aria-hidden="true" className="bootcamp-rail-fill absolute bottom-0 top-0 left-[0.9rem] w-0.5 md:left-1/2 md:-translate-x-1/2" />

        {items.map(({ block, session }, index) => {
          const isOdd = index % 2 === 0
          const active = session.id === activeId

          return (
            <li key={session.id} className="relative pb-10 pl-11 last:pb-0 md:grid md:grid-cols-2 md:gap-x-16 md:pl-0">
              <span
                aria-hidden="true"
                data-active={active || undefined}
                className="bootcamp-node absolute left-[0.9rem] top-7 size-3.5 -translate-x-1/2 rounded-full border-2 border-brand-ink bg-white/35 md:left-1/2"
              />
              <article
                data-card
                data-id={session.id}
                data-side={isOdd ? 'left' : 'right'}
                className={`bootcamp-card min-w-0 border border-white/12 bg-linear-to-br from-[#261723] via-[#191919] to-[#17232a] ${isOdd ? 'md:col-start-1' : 'md:col-start-2'}`}
              >
                <figure className="bootcamp-photo relative isolate flex min-h-40 flex-col justify-end overflow-hidden p-4">
                  <Image src={block.image} alt={block.alt} fill sizes="(max-width: 767px) 100vw, 40vw" className="-z-20 object-cover" />
                  <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-t from-black via-black/40 to-transparent" />
                  <p className="text-sm font-semibold text-brand-cyan">{block.title}</p>
                  <figcaption className="mt-1">{block.credit}</figcaption>
                </figure>
                <div className="p-5 sm:p-6">
                  <p className="bootcamp-step text-sm font-semibold text-brand-cyan" style={{ '--i': 0 } as CSSProperties}>
                    <time dateTime={session.date}>{formatProgramDate(session.date)}</time> · {session.label}
                  </p>
                  <h3 className="bootcamp-step mt-2 text-pretty text-xl font-semibold tracking-tight text-white sm:text-2xl" style={{ '--i': 1 } as CSSProperties}>
                    {session.title}
                  </h3>
                  {session.description && (
                    <p className="bootcamp-step mt-3 whitespace-pre-line leading-relaxed text-white/80" style={{ '--i': 2 } as CSSProperties}>{session.description}</p>
                  )}
                  <dl className="bootcamp-step mt-5 border-l-2 border-brand-pink pl-4" style={{ '--i': 3 } as CSSProperties}>
                    <dt className="text-sm font-semibold text-white">Ponentes</dt>
                    <dd className="mt-1 whitespace-pre-line wrap-break-word text-white/80">{session.speakers || 'Por confirmar'}</dd>
                  </dl>
                </div>
              </article>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
