import type { CSSProperties } from 'react'
import { Check } from 'lucide-react'
import { SPONSOR_LEVELS, formatSoles, sponsorMailto } from '@/lib/sponsorship'

// Cada nivel sube un peldaño respecto del anterior, como un podio.
const STEP_HEIGHT = { aliado: 'lg:min-h-[25rem]', premium: 'lg:min-h-[29rem]', principal: 'lg:min-h-[34rem]' } as const

export function SponsorLevels({ email, showPrices }: { email: string; showPrices: boolean }) {
  return (
    <section id="niveles" aria-labelledby="niveles-titulo" className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
      <h2 id="niveles-titulo" className="text-3xl font-bold tracking-tight text-white sm:text-4xl">Elige cómo participar</h2>
      <p className="mt-3 max-w-2xl text-pretty leading-relaxed text-white/75">
        Tres niveles para la edición 2027. Cada uno suma los beneficios del anterior{showPrices ? '.' : ' y el aporte se conversa con el equipo.'}
      </p>
      <ul className="mt-9 grid items-end gap-4 lg:grid-cols-3 lg:gap-0">
        {SPONSOR_LEVELS.map((level, index) => {
          const main = level.id === 'principal'
          return (
            <li
              key={level.id}
              style={{ '--i': index } as CSSProperties}
              className={`sponsor-step flex flex-col border p-6 sm:p-8 ${STEP_HEIGHT[level.id]} ${main
                ? 'order-first rounded-md border-brand-pink bg-linear-to-b from-[#4a1a45] to-[#241c33] lg:order-none lg:rounded-b-none'
                : 'rounded-md border-white/12 bg-[#201d2e] lg:rounded-b-none lg:border-r-0'}`}
            >
              <h3 className="text-2xl font-bold tracking-tight text-white">{level.name}</h3>
              <p className="mt-1 text-white/75">{level.summary}</p>
              {showPrices && (
                <p className="mt-5 text-white/65">
                  <span className="text-4xl font-bold tracking-tight tabular-nums text-white">{formatSoles(level.price)}</span> por edición
                </p>
              )}
              <ul className="mb-8 mt-6 space-y-3">
                {level.benefits.map(benefit => (
                  <li key={benefit} className="flex gap-3 text-pretty leading-snug text-white/85">
                    <Check aria-hidden="true" className={`mt-0.5 size-4 shrink-0 ${main ? 'text-brand-pink-3' : 'text-brand-cyan'}`} />
                    {benefit}
                  </li>
                ))}
              </ul>
              <a
                href={email ? sponsorMailto(email, level.name) : '#conversemos'}
                className={`mt-auto inline-flex min-h-12 items-center justify-center rounded-md px-5 font-semibold transition-colors ${main
                  ? 'bg-brand-pink text-brand-ink hover:bg-brand-pink-2'
                  : 'border border-white/25 text-white hover:border-white/50 hover:bg-white/5'}`}
              >
                Quiero ser {level.name}
              </a>
            </li>
          )
        })}
      </ul>
      <div aria-hidden="true" className="sponsor-gradient hidden h-1.5 lg:block" />
    </section>
  )
}
