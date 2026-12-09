import Image from 'next/image'
import { SectionHeading } from '@/components/section-heading'
import { httpsUrl } from '@/lib/public-content'
import type { PartnerView } from '@/lib/queries/public'

function PartnerList({ partners }: { partners: PartnerView[] }) {
  return (
    <ul className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] gap-4">
      {partners.map(partner => {
        const website = httpsUrl(partner.websiteUrl)
        const remoteLogo = httpsUrl(partner.logoUrl)
        const logo = partner.logoUrl.startsWith('/') && !partner.logoUrl.startsWith('//')
          ? partner.logoUrl
          : remoteLogo
        const card = (
          <>
            {logo && (
              <Image
                src={logo}
                alt=""
                width={180}
                height={80}
                loading="lazy"
                unoptimized={Boolean(remoteLogo)}
                className="mx-auto h-20 w-44 object-contain"
              />
            )}
            <span className="block break-words text-sm font-medium text-white/85">{partner.name}</span>
          </>
        )

        return (
          <li key={partner.id} className="min-w-0 rounded-md border border-white/10 p-4 text-center">
            {website ? (
              <a href={website} target="_blank" rel="noopener noreferrer" className="grid h-full place-content-center gap-3 hover:underline">
                {card}
                <span className="sr-only"> (abre en una pestaña nueva)</span>
              </a>
            ) : <div className="grid h-full place-content-center gap-3">{card}</div>}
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
        <div id="patrocinadores" className="mt-8 scroll-mt-24">
          <h3 className="text-xl font-semibold text-white sm:text-2xl">Patrocinadores</h3>
          {Array.from(sponsorGroups, ([category, sponsors]) => (
            <div key={category === null ? 'uncategorized' : `category:${category}`} className="mt-5">
              {category && <h4 className="break-words text-base font-semibold text-white/80">{category}</h4>}
              <PartnerList partners={sponsors} />
            </div>
          ))}
          {sponsorGroups.size === 0 && (
            <p className="mt-4 text-white/65">Los patrocinadores se anunciarán cuando la organización confirme su participación.</p>
          )}
        </div>
        {communities.length > 0 && (
          <div className="mt-8">
            <h3 className="text-xl font-semibold text-white sm:text-2xl">Comunidades aliadas</h3>
            <PartnerList partners={communities} />
          </div>
        )}
      </div>
    </section>
  )
}
