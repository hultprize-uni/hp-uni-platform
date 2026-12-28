import Image from 'next/image'
import { publicImageSource } from '@/lib/cms/image-source'
import { cn } from '@/lib/utils'
import type { PartnerView } from '@/lib/queries/public'

/** Indica si la entidad tiene un logo publicable; sin él, su tarjeta usa el nombre como marcador. */
export function hasLogo(partner: PartnerView) {
  return publicImageSource(partner.logoUrl) !== null
}

/**
 * Logo de una entidad, o su nombre mientras no hay una imagen válida. El texto alternativo lo aporta el contenedor.
 * Los logos se muestran sobre una placa clara (.partner-plate): la mayoría se diseña para fondo blanco.
 */
export function PartnerLogo({ partner, className, textClassName }: { partner: PartnerView; className?: string; textClassName?: string }) {
  const logo = publicImageSource(partner.logoUrl)
  if (!logo) return <span className={cn('text-balance text-center font-semibold text-white', textClassName)}>{partner.name}</span>
  return (
    <Image
      src={logo}
      alt=""
      width={360}
      height={160}
      loading="lazy"
      unoptimized={!logo.startsWith('/')}
      className={cn('w-auto max-w-full object-contain', className)}
    />
  )
}
