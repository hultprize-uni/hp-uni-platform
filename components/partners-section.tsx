import Image from 'next/image'
import { SectionHeading } from '@/components/section-heading'
import { publicImageSource } from '@/lib/cms/image-source'
import { httpsUrl } from '@/lib/public-content'
import type { PartnerView } from '@/lib/queries/public'

function PartnerList({ partners }: { partners: PartnerView[] }) {
  return (
    <ul className="mt-5 grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),14rem))] justify-center gap-x-6 gap-y-8">
      {partners.map(partner => {
        const website = httpsUrl(partner.websiteUrl)
        const logo = publicImageSource(partner.logoUrl)
        const card = (
          <>
            {logo && <div className="partner-logo flex size-36 items-center justify-center rounded-full p-5 sm:size-40">
              <Image
                src={logo}
                alt=""
                width={180}
                height={80}
                loading="lazy"
                unoptimized={!logo.startsWith('/')}
                className="size-full object-contain"
              />
            </div>}
            <span className="mx-auto block max-w-full break-words text-sm font-semibold text-white sm:text-base">{partner.name}</span>
          </>
        )

        return (
          <li key={partner.id} className="min-w-0 text-center">
            {website ? (
              <a href={website} target="_blank" rel="noopener noreferrer" className="partner-card mx-auto flex size-fit max-w-full flex-col items-center gap-4 p-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4">
                {card}
                <span className="sr-only"> (abre en una pestaña nueva)</span>
              </a>
            ) : <div className="partner-card mx-auto flex size-fit max-w-full flex-col items-center gap-4 p-2">{card}</div>}
          </li>
        )
      })}
    </ul>
  )
}

export function PartnersSection({ partners }: { partners: PartnerView[] }) {
  const communities: PartnerView[] = []
  const sponsorGroups = new Map<string | null, PartnerView[]>()

  for (const partner of partners) {
    if (partner.type === 'ALIADO') {
      communities.push(partner)
    } else {
      const category = partner.category?.trim() || null
      const group = sponsorGroups.get(category)
      if (group) group.push(partner)
      else sponsorGroups.set(category, [partner])
    }
  }

  return (
    <section id="aliados" aria-label="Aliados" className="sponsors-spotlight relative isolate scroll-mt-16 border-y border-white/10 py-12 sm:py-16">
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <SectionHeading title="Aliados" />
        <div id="patrocinadores" className="partners-sponsors mt-10 scroll-mt-24 text-center">
          <h3 className="text-xl font-semibold text-brand-pink-3 sm:text-2xl">Patrocinadores</h3>
          {sponsorGroups.size > 0 && (
            <div className="mx-auto mt-7 max-w-5xl space-y-10 divide-y divide-white/10">
              {Array.from(sponsorGroups, ([category, sponsors]) => (
                <div key={category === null ? 'uncategorized' : `category:${category}`} className="not-last:pb-10">
                  {category && <h4 className="break-words text-center text-base font-semibold text-white/80">{category}</h4>}
                  <PartnerList partners={sponsors} />
                </div>
              ))}
            </div>
          )}
          {sponsorGroups.size === 0 && (
            <p className="mt-4 text-white/65">Los patrocinadores se anunciarán cuando la organización confirme su participación.</p>
          )}
        </div>
        {communities.length > 0 && (
          <div className="partners-communities mx-auto mt-16 max-w-5xl border-t border-brand-cyan/25 pt-12 text-center sm:mt-24 sm:pt-16">
            <h3 className="text-xl font-semibold text-brand-cyan sm:text-2xl">Comunidades aliadas</h3>
            <PartnerList partners={communities} />
          </div>
        )}
      </div>
    </section>
  )
}
