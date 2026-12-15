import { ArrowUpRight } from 'lucide-react'
import { CAMPUS_HISTORY_SOURCE, GLOBAL_JOURNEY_SOURCE, type LandingEditorial } from '@/lib/cms/landing-editorial'

const link = 'inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-brand-cyan underline underline-offset-4 hover:text-white'

export function CompetitionOverview({ global, campus, stages, history }: Pick<LandingEditorial, 'global' | 'campus' | 'stages' | 'history'>) {
  return (
    <>
      <section id="competencia-global" aria-labelledby="global-heading" className="scroll-mt-20 border-y border-white/10 bg-linear-to-br from-[#19262d] via-brand-ink to-[#2b1b29] py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-5 sm:px-8">
          <h2 id="global-heading" className="text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">{global.globalHeading}</h2>
          <p className="mt-4 max-w-3xl whitespace-pre-line leading-relaxed text-white/80">{global.globalMission}</p>
          <ol className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {stages.map((stage, index) => (
              <li key={index} className="min-w-0 border border-white/15 border-t-brand-cyan/70 bg-black/15 p-4 lg:p-5">
                <h3 className="text-lg font-semibold text-white">{stage.title}</h3>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-white/75">{stage.description}</p>
              </li>
            ))}
          </ol>
          <a href={GLOBAL_JOURNEY_SOURCE} className={link + ' mt-4'}>
            Ver etapas en Hult Prize <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </div>
      </section>
      <section id="nosotros" aria-labelledby="campus-heading" className="scroll-mt-20 bg-brand-ink py-12 sm:py-16">
        <div className="mx-auto grid max-w-7xl gap-9 px-5 sm:px-8 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div>
            <h2 id="campus-heading" className="text-balance text-3xl font-bold tracking-tight text-white sm:text-4xl">{campus.campusHeading}</h2>
            <p className="mt-4 max-w-2xl whitespace-pre-line leading-relaxed text-white/80">{campus.campusIntro}</p>
            <div className="mt-7 grid gap-5 sm:grid-cols-2">
              <div className="border-l-2 border-brand-pink pl-4">
                <h3 className="font-semibold text-white">Misión</h3>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-white/75">{campus.mission}</p>
              </div>
              <div className="border-l-2 border-brand-cyan pl-4">
                <h3 className="font-semibold text-white">Visión</h3>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-white/75">{campus.vision}</p>
              </div>
            </div>
            <a href="#equipo" className={link + ' mt-5'}>Conoce al equipo organizador</a>
          </div>
          <div className="border border-white/15 bg-white/5 p-5 sm:p-6">
            <h3 className="text-xl font-semibold text-white">{campus.historyHeading}</h3>
            <ul className="mt-4 divide-y divide-white/15">
              {history.map((item, index) => (
                <li key={index} className="py-3 first:pt-0">
                  <h4 className="font-semibold text-brand-pink-3">{item.title}</h4>
                  <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-white/75">{item.description}</p>
                </li>
              ))}
            </ul>
            <a href={CAMPUS_HISTORY_SOURCE} className={link}>
              Nota de la UNI sobre la edición 2026 <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>
    </>
  )
}
