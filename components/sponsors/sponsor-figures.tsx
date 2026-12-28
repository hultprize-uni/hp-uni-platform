import type { ReactNode } from 'react'
import { CountUp } from '@/components/sponsors/count-up'
import { FINALISTS, GRAND_FINALISTS } from '@/lib/admin/scoring'

/** Franja con las cifras de la competencia. */
export function SponsorFigures({ sessions }: { sessions: number }) {
  const figures: { id: string; figure: ReactNode; label: string }[] = [
    { id: 'premio', figure: <>US$ 1M</>, label: 'premio de la final global' },
    { id: 'semifinal', figure: <CountUp value={FINALISTS} />, label: 'equipos en la semifinal UNI' },
    { id: 'final', figure: <CountUp value={GRAND_FINALISTS} />, label: 'finalistas en la gran final' },
    ...(sessions > 0 ? [{ id: 'bootcamp', figure: <CountUp value={sessions} />, label: sessions === 1 ? 'webinar del bootcamp' : 'webinars del bootcamp' }] : []),
  ]

  return (
    <section aria-labelledby="cifras" className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-12">
      <h2 id="cifras" className="mb-5 text-3xl font-bold tracking-tight text-white lg:sr-only">En cifras</h2>
      <ul className={`grid grid-cols-2 gap-px overflow-hidden rounded-md border border-white/12 bg-white/12 ${figures.length === 4 ? 'lg:grid-cols-4' : 'max-lg:[&>:first-child]:col-span-2 lg:grid-cols-3'}`}>
        {figures.map(({ id, figure, label }) => (
          <li key={id} className="bg-brand-ink p-5 sm:p-8">
            <span className={`block whitespace-nowrap text-4xl font-bold leading-none tracking-tight tabular-nums sm:text-5xl ${id === 'premio' ? 'text-brand-yellow' : 'text-white'}`}>{figure}</span>
            <span className="mt-3 block text-pretty leading-snug text-white/75">{label}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
