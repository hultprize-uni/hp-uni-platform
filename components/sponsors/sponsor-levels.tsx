import type { CSSProperties } from 'react'
import { ArrowRight, Check } from 'lucide-react'
import { SPONSOR_LEVELS, formatSoles, sponsorMailto } from '@/lib/sponsorship'

// Cada nivel sube un peldaño respecto del anterior, como un podio.
const STEP_HEIGHT = {
  aliado: 'order-3 lg:min-h-[23rem]',
  premium: 'order-2 lg:min-h-[28rem]',
  principal: 'order-1 lg:min-h-[32rem]',
} as const

export function SponsorLevels({ email, showPrices }: { email: string; showPrices: boolean }) {
  return (
    <section id="niveles" aria-labelledby="niveles-titulo" className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
      <h2 id="niveles-titulo" className="text-3xl font-bold tracking-tight text-white sm:text-4xl">Elige cómo participar</h2>
      <p className="mt-3 max-w-2xl text-pretty leading-relaxed text-white/75">
        Tres niveles para la edición 2027. Cada uno suma los beneficios del anterior{showPrices ? '.' : ' y el aporte se conversa con el equipo.'}
      </p>
      <ul className="mt-9 grid items-end gap-4 lg:grid-cols-3">
        {SPONSOR_LEVELS.map((level, index) => {
          const main = level.id === 'principal'
          return (
            <li
              key={level.id}
              style={{ '--i': index } as CSSProperties}
              className={`sponsor-step flex flex-col rounded-md border p-6 sm:p-8 lg:order-none ${STEP_HEIGHT[level.id]} ${main
                ? 'border-2 border-brand-pink bg-[#292540]'
                : 'border-white/12 bg-[#201d2e]'}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <h3 className="text-2xl font-bold tracking-tight text-white">{level.name}</h3>
                {main && <p className="rounded-full bg-brand-pink px-3 py-1 text-sm font-semibold text-brand-ink">Más visibilidad</p>}
              </div>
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
                href={email ? sponsorMailto(email, { level: level.name }) : '#conversemos'}
                className={`mt-auto inline-flex min-h-12 items-center justify-center gap-2 rounded-md px-5 font-semibold transition-colors ${main
                  ? 'bg-brand-pink text-brand-ink hover:bg-brand-pink-2'
                  : 'border border-white/20 bg-[#292540] text-white hover:border-white/50'}`}
              >
                Elegir {level.name} <ArrowRight aria-hidden="true" className="size-4" />
              </a>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
