import type { CSSProperties } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { PartnerLogo, hasLogo } from '@/components/partner-logo'
import { Spotlight } from '@/components/sponsors/spotlight'
import { httpsUrl } from '@/lib/public-content'
import type { PartnerView } from '@/lib/queries/public'
import { groupPartners } from '@/lib/sponsorship'

function PartnerTile({ partner, index, large }: { partner: PartnerView; index: number; large?: boolean }) {
  const website = httpsUrl(partner.websiteUrl)
  const className = `sponsor-tile flex h-full items-center justify-center rounded-md border ${hasLogo(partner) ? 'partner-plate' : 'partner-pending'} ${large ? 'min-h-36 p-8' : 'min-h-26 p-4'}`
  const logo = <PartnerLogo partner={partner} className={large ? 'max-h-20' : 'max-h-16'} textClassName={large ? 'text-2xl' : 'text-base'} />

  return (
    <li className="sponsor-tile-item" style={{ '--i': index } as CSSProperties}>
      {website ? (
        <a href={website} target="_blank" rel="noopener noreferrer" aria-label={`${partner.name} (abre en una pestaña nueva)`} className={className}>{logo}</a>
      ) : (
        <div role="img" aria-label={partner.name} className={className}>{logo}</div>
      )}
    </li>
  )
}

function MainSponsor({ partner }: { partner: PartnerView }) {
  const website = httpsUrl(partner.websiteUrl)
  return (
    <Spotlight className="grid rounded-md md:grid-cols-[1.15fr_1fr]">
      <div className="sponsor-gradient grid place-items-center p-8 sm:p-14">
        <div role="img" aria-label={partner.name} className={`grid min-h-36 w-full max-w-md place-items-center rounded-md p-8 ${hasLogo(partner) ? 'bg-white' : 'bg-brand-ink'}`}>
          <PartnerLogo partner={partner} className="max-h-20" textClassName="text-3xl" />
        </div>
      </div>
      <div className="flex flex-col items-start justify-center gap-4 p-7 sm:p-10">
        <h3 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">{partner.name}</h3>
        <p className="max-w-md text-pretty leading-relaxed text-white/75">
          Sponsor principal de la edición 2027. Su apoyo sostiene la ruta de los equipos, del bootcamp a la final.
        </p>
        {website && (
          <a href={website} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 font-semibold text-brand-pink-3 underline decoration-brand-pink/50 underline-offset-4 hover:text-white">
            Visitar su web <ArrowUpRight aria-hidden="true" className="size-4" />
            <span className="sr-only"> (abre en una pestaña nueva)</span>
          </a>
        )}
      </div>
    </Spotlight>
  )
}

/** Espacio del sponsor principal mientras no hay uno publicado en el CMS. */
function OpenSlot() {
  return (
    <Spotlight className="grid rounded-md md:grid-cols-[1.15fr_1fr]">
      <div className="sponsor-gradient grid place-items-center p-8 sm:p-14">
        <div className="grid min-h-36 w-full max-w-md place-items-center rounded-md border-2 border-dashed border-white/45 bg-brand-ink/85 p-8">
          <p className="text-3xl font-bold tracking-tight text-white">Tu logo aquí</p>
        </div>
      </div>
      <div className="flex flex-col items-start justify-center gap-4 p-7 sm:p-10">
        <h3 className="text-balance text-2xl font-bold tracking-tight text-white sm:text-3xl">El lugar principal está disponible</h3>
        <p className="max-w-md text-pretty leading-relaxed text-white/75">
          El sponsor principal encabeza esta página, el escenario de la final y las credenciales de cada participante.
        </p>
        <a href="#niveles" className="inline-flex min-h-11 items-center font-semibold text-brand-pink-3 underline decoration-brand-pink/50 underline-offset-4 hover:text-white">
          Comparar los niveles
        </a>
      </div>
    </Spotlight>
  )
}

export function SponsorShowcase({ partners }: { partners: PartnerView[] }) {
  const { main, sponsors, allies } = groupPartners(partners)

  return (
    <section aria-labelledby="sponsors-2027" className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16">
      <h2 id="sponsors-2027" className="text-3xl font-bold tracking-tight text-white sm:text-4xl">Quiénes hacen posible la edición 2027</h2>
      <div className="mt-8 space-y-4">
        {main.length > 0 ? main.map(partner => <MainSponsor key={partner.id} partner={partner} />) : <OpenSlot />}
      </div>
      {sponsors.length > 0 && (
        <>
          <h3 className="mt-10 text-lg font-semibold text-white">Sponsors</h3>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            {sponsors.map((partner, index) => <PartnerTile key={partner.id} partner={partner} index={index} large />)}
          </ul>
        </>
      )}
      {allies.length > 0 && (
        <>
          <h3 className="mt-10 text-lg font-semibold text-white">Aliados</h3>
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
            {allies.map((partner, index) => <PartnerTile key={partner.id} partner={partner} index={index} />)}
            <li className="sponsor-tile-item" style={{ '--i': allies.length } as CSSProperties}>
              <a href="#conversemos" className="flex h-full min-h-26 items-center justify-center rounded-md border border-brand-pink/60 p-4 text-balance text-center font-semibold text-brand-pink-3 transition-colors hover:bg-brand-pink/15 hover:text-white">
                Sumar mi organización
              </a>
            </li>
          </ul>
        </>
      )}
    </section>
  )
}
