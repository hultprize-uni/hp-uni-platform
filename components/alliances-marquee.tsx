import type { CSSProperties } from 'react'
import { PartnerLogo, hasLogo } from '@/components/partner-logo'
import { repeatToFill, splitIntoRows } from '@/lib/partners-marquee'
import { httpsUrl } from '@/lib/public-content'
import type { PartnerView } from '@/lib/queries/public'

// Logos legibles sobre fondo oscuro: se muestran en gris sin invertir.
const DARK_READY_LOGOS = new Set(['/logos/alianzas/ceigmm.webp'])

function PartnerCard({ partner, hidden }: { partner: PartnerView; hidden: boolean }) {
  const website = httpsUrl(partner.websiteUrl)
  const className = `partner-marquee-card${hasLogo(partner) ? ' partner-marquee-card-logo' : ''}`
  // Sin logo, la tarjeta conserva la composición de símbolo y nombre con la inicial de la entidad.
  const content = hasLogo(partner) ? (
    <PartnerLogo partner={partner} className={`partner-marquee-logo ${DARK_READY_LOGOS.has(partner.logoUrl) ? 'partner-marquee-logo-plain max-h-16 sm:max-h-20' : 'max-h-12 sm:max-h-14'}`} />
  ) : (
    <span className="partner-marquee-name">
      <span aria-hidden="true" className="partner-marquee-mark">{partner.name.charAt(0)}</span>
      {partner.name}
    </span>
  )

  // La copia duplicada se oculta a la tecnología asistiva y al orden de tabulación.
  if (website) {
    return (
      <a
        href={website}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${partner.name} (abre en una pestaña nueva)`}
        aria-hidden={hidden || undefined}
        tabIndex={hidden ? -1 : undefined}
        className={className}
      >
        {content}
      </a>
    )
  }
  return (
    <div role="img" aria-label={partner.name} aria-hidden={hidden || undefined} className={className}>
      {content}
    </div>
  )
}

function MarqueeRow({ partners, reverse }: { partners: PartnerView[]; reverse?: boolean }) {
  const half = repeatToFill(partners)

  return (
    <div className="partner-marquee">
      <ul
        className={`partner-marquee-track${reverse ? ' partner-marquee-track-reverse' : ''}`}
        style={{ '--cards': half.length } as CSSProperties}
      >
        {half.map((partner, index) => (
          <li key={`a-${partner.id}-${index}`} className={`partner-marquee-item${index >= partners.length ? ' partner-marquee-dup' : ''}`} aria-hidden={index >= partners.length || undefined}>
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

/** Carrusel de entidades en dos filas de sentidos opuestos, con la segunda desfasada media tarjeta. */
export function AlliancesMarquee({ partners }: { partners: PartnerView[] }) {
  return (
    <div className="partner-marquee-rows">
      {splitIntoRows(partners).map((row, index) => (
        <MarqueeRow key={index} partners={row} reverse={index === 1} />
      ))}
    </div>
  )
}
