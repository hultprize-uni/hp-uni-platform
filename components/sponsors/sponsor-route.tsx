import type { ReactNode } from 'react'
import { CountUp } from '@/components/sponsors/count-up'
import { FINALISTS, GRAND_FINALISTS } from '@/lib/admin/scoring'

/** Recorrido de la competencia en cifras, con la presencia de los sponsors en cada etapa. */
export function SponsorRoute({ sessions }: { sessions: number }) {
  const stops: { id: string; figure: ReactNode; label: string; text: string }[] = [
    ...(sessions > 0 ? [{ id: 'bootcamp', figure: <CountUp value={sessions} />, label: sessions === 1 ? 'webinar en el bootcamp' : 'webinars en el bootcamp', text: 'Comparte lo que sabe tu empresa con quienes recién definen su problema.' }] : []),
    { id: 'semifinal', figure: <CountUp value={FINALISTS} />, label: 'equipos en la semifinal', text: 'Conoce los proyectos de cerca y orienta a quienes los construyen.' },
    { id: 'final', figure: <CountUp value={GRAND_FINALISTS} />, label: 'finalistas en la gran final', text: 'Acompaña la premiación frente a la comunidad UNI.' },
    { id: 'global', figure: <>US$ 1M</>, label: 'premio de la final global', text: 'La meta de los equipos que salen de la UNI a competir con el mundo.' },
  ]

  return (
    <section aria-labelledby="ruta" className="sponsors-spotlight relative isolate overflow-hidden border-y border-white/10">
      <div className="relative mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
        <h2 id="ruta" className="max-w-2xl text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">Tu marca acompaña toda la ruta</h2>
        <ol className={`sponsor-route relative mt-10 grid gap-y-9 pl-8 lg:gap-x-8 lg:pl-0 lg:pt-10 ${stops.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
          {stops.map(stop => (
            <li key={stop.id} className="sponsor-route-stop relative">
              <p>
                <span className={`block text-5xl font-bold leading-none tracking-tight tabular-nums sm:text-6xl ${stop.id === 'global' ? 'text-brand-yellow' : 'text-white'}`}>{stop.figure}</span>
                <span className="mt-3 block font-semibold text-white">{stop.label}</span>
              </p>
              <p className="mt-2 max-w-xs text-pretty text-sm leading-relaxed text-white/70">{stop.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
