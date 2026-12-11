'use client'

import Image from 'next/image'
import { useState, type ReactNode } from 'react'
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

export function BootcampAgenda({ blocks }: { blocks: AgendaBlock[] }) {
  const [selected, setSelected] = useState(blocks[0]?.sessions[0]?.id)
  const block = blocks.find(item => item.sessions.some(session => session.id === selected)) ?? blocks[0]
  const session = block?.sessions.find(item => item.id === selected) ?? block?.sessions[0]

  if (!block || !session) {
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
      <p className="mt-2 text-sm leading-relaxed text-white/75 sm:text-base">Elige una fecha para ver el tema y los ponentes del webinar.</p>
      <div className="mt-6 overflow-x-auto px-1 pb-4" role="group" aria-label="Fechas de los webinars">
        <div className="flex min-w-max gap-4 sm:gap-5">
          {blocks.map(item => (
            <div key={item.id} className="border-t border-brand-pink/55 pt-3" style={{ flexGrow: item.sessions.length }}>
              <h3 className="mb-2 text-sm font-semibold text-white">{item.title}</h3>
              <div className="flex gap-2">
                {item.sessions.map(date => (
                  <button
                    key={date.id}
                    type="button"
                    aria-pressed={session.id === date.id}
                    aria-controls="bootcamp-session"
                    onClick={() => setSelected(date.id)}
                    className="flex min-h-16 min-w-19 flex-1 flex-col items-start justify-center gap-1 border border-white/20 bg-white/5 px-3 py-2 text-left text-white transition-colors hover:border-brand-cyan/75 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-cyan aria-pressed:border-brand-cyan aria-pressed:bg-brand-cyan/15 motion-reduce:transition-none"
                  >
                    <time dateTime={date.date} className="whitespace-nowrap text-sm font-semibold sm:text-base">{formatProgramDate(date.date)}</time>
                    <span className="whitespace-nowrap text-xs text-white/75">{date.label}</span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div id="bootcamp-session" className="mt-2 grid border-y border-white/15 bg-linear-to-br from-[#261723] via-[#191919] to-[#17232a] md:grid-cols-2">
        <div aria-live="polite" aria-atomic="true" className="min-w-0 p-5 sm:p-8 lg:p-10">
          <p className="text-sm font-semibold text-brand-cyan">
            <time dateTime={session.date}>{formatProgramDate(session.date)}</time> · {session.label}
          </p>
          <h3 className="mt-2 text-pretty text-2xl font-semibold tracking-tight text-white sm:text-3xl">{session.title}</h3>
          {session.description && <p className="mt-3 max-w-prose whitespace-pre-line leading-relaxed text-white/80">{session.description}</p>}
          <dl className="mt-6 border-l-2 border-brand-pink pl-4">
            <dt className="text-sm font-semibold text-white">Ponentes</dt>
            <dd className="mt-1 whitespace-pre-line wrap-break-word text-white/80">{session.speakers || 'Por confirmar'}</dd>
          </dl>
        </div>
        <figure className="relative isolate flex min-h-60 flex-col justify-end overflow-hidden p-5 sm:p-8">
          <Image src={block.image} alt={block.alt} fill sizes="(max-width: 767px) 100vw, 50vw" className="-z-20 object-cover" />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-t from-black via-black/50 to-transparent" />
          <p className="text-lg font-semibold text-white">{block.title}</p>
          <p className="mb-2 mt-1 text-sm text-white/85">{block.description}</p>
          <figcaption>{block.credit}</figcaption>
        </figure>
      </div>
    </section>
  )
}
