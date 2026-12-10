'use client'

import Image from 'next/image'
import { useState } from 'react'
import { Share2 } from 'lucide-react'
import { SectionHeading } from '@/components/section-heading'
import { WINNERS_2026 } from '@/lib/site-config'

export function WinnersSection() {
  const [missingPhotos, setMissingPhotos] = useState<string[]>([])

  function markPhotoMissing(src: string) {
    setMissingPhotos((current) => current.includes(src) ? current : [...current, src])
  }

  // La sección se oculta mientras no haya nombres y proyectos confirmados en WINNERS_2026.
  const winners = WINNERS_2026.filter(winner => !winner.name.toLowerCase().includes('por confirmar') && !winner.project.toLowerCase().includes('por confirmar'))
  if (winners.length === 0) return null

  return (
    <section id="ganadores" className="bg-brand-ink py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <SectionHeading
          eyebrow="Edición 2026"
          title="Ganadores de la edición anterior."
          description="Conoce las propuestas reconocidas en la edición anterior."
        />
        <ol className="mt-8 grid gap-5 md:grid-cols-3">
          {winners.map((winner) => (
            <li key={winner.place}>
              <article className="interactive-card h-full overflow-hidden rounded-lg border border-brand-pink/25 bg-white/[0.03]">
                <div className="relative aspect-[4/3] overflow-hidden bg-[#201d2e]">
                  {missingPhotos.includes(winner.photo) ? (
                    <div className="absolute inset-0 flex items-end bg-[linear-gradient(135deg,#292563_0%,#191919_60%,#8a2899_140%)] p-5">
                      <p className="text-sm font-medium text-white/75">Fotografía oficial pendiente</p>
                    </div>
                  ) : (
                    <Image
                      src={winner.photo}
                      alt={`Fotografía de ${winner.name}, ${winner.place}`}
                      width={800}
                      height={600}
                      loading="lazy"
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="absolute inset-0 h-full w-full object-cover"
                      onError={() => markPhotoMissing(winner.photo)}
                    />
                  )}
                  <span className="absolute left-4 top-4 bg-brand-pink px-3 py-1 text-xs font-bold text-brand-ink">
                    {winner.place}
                  </span>
                </div>
                <div className="p-5 text-center">
                  <h3 className="text-xl font-semibold text-white">{winner.name}</h3>
                  <p className="mt-1 text-sm font-medium text-brand-pink-3">{winner.project}</p>
                  <p className="mt-3 text-sm leading-relaxed text-white/65">{winner.description}</p>
                  {winner.linkedinUrl ? (
                    <a
                      href={winner.linkedinUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-5 inline-flex items-center gap-2 text-sm font-medium text-white hover:text-brand-pink-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-pink"
                    >
                      <Share2 className="size-4" aria-hidden="true" />
                      Ver perfil en LinkedIn
                    </a>
                  ) : (
                    <p className="mt-5 text-xs text-white/45">Perfil de LinkedIn por confirmar</p>
                  )}
                </div>
              </article>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
