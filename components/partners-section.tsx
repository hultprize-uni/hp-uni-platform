import Image from 'next/image'
import { SectionHeading } from '@/components/section-heading'
import { publicImageSource } from '@/lib/cms/image-source'
import { repeatToFill, splitIntoRows } from '@/lib/partners-marquee'
import { httpsUrl } from '@/lib/public-content'
import type { PartnerView } from '@/lib/queries/public'

function PartnerCard({ partner, hidden }: { partner: PartnerView; hidden: boolean }) {
  const website = httpsUrl(partner.websiteUrl)
  const logo = publicImageSource(partner.logoUrl)
  const content = logo ? (
    <Image
      src={logo}
      alt=""
      width={180}
      height={80}
      loading="lazy"
      unoptimized={!logo.startsWith('/')}
      className="partner-marquee-logo max-h-12 w-auto max-w-full object-contain sm:max-h-14"
    />
  ) : (
    <span className="text-sm font-semibold text-white">{partner.name}</span>
  )

  // La copia duplicada se oculta a la tecnologia asistiva y al orden de tabulacion.
  if (website) {
    return (
      <a
        href={website}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${partner.name} (abre en una pestaña nueva)`}
        aria-hidden={hidden || undefined}
        tabIndex={hidden ? -1 : undefined}
        className="partner-marquee-card"
      >
        {content}
      </a>
    )
  }
  return (
    <div role="img" aria-label={partner.name} aria-hidden={hidden || undefined} className="partner-marquee-card">
      {content}
    </div>
  )
}

function MarqueeRow({ partners, reverse }: { partners: PartnerView[]; reverse?: boolean }) {
  const half = repeatToFill(partners)

  return (
    <div className="partner-marquee">
      <ul className={`partner-marquee-track${reverse ? ' partner-marquee-track-reverse' : ''}`}>
        {half.map((partner, index) => (
          <li key={`a-${partner.id}-${index}`} className="partner-marquee-item" aria-hidden={index >= partners.length || undefined}>
            <PartnerCard partner={partner} hidden={index >= partners.length} />
          </li>
        ))}
        {half.map((partner, index) => (
          <li key={`b-${partner.id}-${index}`} className="partner-marquee-item partner-marquee-dup" aria-hidden="true">
            <PartnerCard partner={partner} hidden />
          </li>
        ))}
      </ul>
    </div>
  )
}

export function PartnersSection({ partners }: { partners: PartnerView[] }) {
  // La seccion se oculta mientras no haya entidades publicadas.
  if (partners.length === 0) return null

  // Los patrocinadores encabezan la lista; las comunidades aliadas siguen.
  const ordered = [...partners.filter(p => p.type !== 'ALIADO'), ...partners.filter(p => p.type === 'ALIADO')]
  const rows = splitIntoRows(ordered)

  return (
    <section id="aliados" aria-labelledby="aliados-titulo" className="sponsors-spotlight relative isolate scroll-mt-16 overflow-hidden border-y border-white/10 py-12 sm:py-16">
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <div id="aliados-titulo">
          <SectionHeading title="Alianzas estratégicas" description="Organizaciones y comunidades que respaldan a los equipos de la UNI." />
        </div>
      </div>
      <div className="relative mt-10 space-y-4 sm:space-y-5">
        {rows.map((row, index) => (
          <MarqueeRow key={index} partners={row} reverse={index === 1} />
        ))}
      </div>
    </section>
  )
}
