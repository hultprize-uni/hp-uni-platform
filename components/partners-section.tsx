import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { AlliancesMarquee } from '@/components/alliances-marquee'
import { SectionHeading } from '@/components/section-heading'
import type { PartnerView } from '@/lib/queries/public'

export function PartnersSection({ partners }: { partners: PartnerView[] }) {
  // La seccion se oculta mientras no haya entidades publicadas.
  if (partners.length === 0) return null

  // Los patrocinadores encabezan la lista; las comunidades aliadas siguen.
  const ordered = [...partners.filter(p => p.type !== 'ALIADO'), ...partners.filter(p => p.type === 'ALIADO')]

  return (
    <section id="aliados" aria-labelledby="aliados-titulo" className="sponsors-spotlight relative isolate scroll-mt-16 overflow-hidden border-y border-white/10 py-12 sm:py-16">
      <div className="relative mx-auto max-w-7xl px-5 sm:px-8">
        <div id="aliados-titulo">
          <SectionHeading title="Alianzas estratégicas" description="Organizaciones que acompañan a los equipos con mentorías, espacios y recursos." />
        </div>
      </div>
      <div className="relative mt-10">
        <AlliancesMarquee partners={ordered} />
      </div>
      <div className="relative mt-9 flex justify-center px-5">
        <Link href="/sponsors" className="inline-flex min-h-12 items-center gap-3 rounded-md border border-brand-pink/60 px-5 font-semibold text-white transition-colors hover:border-brand-pink hover:bg-brand-pink/15">
          Conocer a los sponsors y sumarse <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
    </section>
  )
}
