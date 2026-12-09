'use client'

import Image from 'next/image'
import { useState } from 'react'
import { SectionHeading } from '@/components/section-heading'
import { publicImageSource } from '@/lib/cms/image-source'
import { httpsUrl } from '@/lib/public-content'
import type { PastWinnerView } from '@/lib/queries/public'
import { WINNERS_EDITION } from '@/lib/site-config'

export function WinnersSection({ winners }: { winners: PastWinnerView[] }) {
  const [missingPhotos, setMissingPhotos] = useState<string[]>([])

  function markPhotoMissing(src: string) {
    setMissingPhotos((current) => current.includes(src) ? current : [...current, src])
  }

  return (
    <section id="ganadores" className="bg-brand-ink py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <SectionHeading
          eyebrow={`Edición ${WINNERS_EDITION}`}
          title="Ganadores de la edición anterior."
          description="Los equipos que llegaron al podio en la final OnCampus de la UNI."
        />
        {!winners.length && <p className="mt-8 text-center text-white/65">Los ganadores se anunciarán próximamente.</p>}
        <ol className="mt-8 grid gap-5 md:grid-cols-3">
          {winners.map((winner) => {
            const photo = publicImageSource(winner.photoUrl)
            const linkedin = httpsUrl(winner.linkedinUrl)
            const place = `${winner.place}.${winner.place === 1 || winner.place === 3 ? 'er' : 'º'} puesto`
            return (
            <li key={winner.id}>
              <article className="interactive-card h-full overflow-hidden border border-brand-pink/25 bg-white/[0.03]">
                <div className="relative aspect-[4/3] overflow-hidden bg-[#201d2e]">
                  {!photo || missingPhotos.includes(photo) ? (
                    <div className="absolute inset-0 flex items-end bg-[linear-gradient(135deg,#292563_0%,#191919_60%,#8a2899_140%)] p-5">
                      <p className="text-sm font-medium text-white/75">Fotografía oficial pendiente</p>
                    </div>
                  ) : (
                    <Image
                      src={photo}
                      alt={`Equipo ${winner.teamName}`}
                      unoptimized={!photo.startsWith('/')}
                      width={800}
                      height={600}
                      loading="lazy"
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="absolute inset-0 h-full w-full object-cover"
                      onError={() => markPhotoMissing(photo)}
                    />
                  )}
                  <span className="absolute left-4 top-4 bg-brand-pink px-3 py-1 text-xs font-bold text-white">
                    {place}
                  </span>
                </div>
                <div className="p-5 text-center">
                  <h3 className="text-xl font-semibold text-white">
                    {linkedin ? <a
                      href={linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center underline decoration-brand-pink-3/60 underline-offset-4 hover:text-brand-pink-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-pink"
                    >
                      {winner.teamName}
                      <span className="sr-only"> en LinkedIn (abre en una pestaña nueva)</span>
                    </a> : winner.teamName}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-white/65">{winner.description}</p>
                </div>
              </article>
            </li>
          )})}
        </ol>
      </div>
    </section>
  )
}
