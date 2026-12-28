import Image from 'next/image'
import type { LandingEditorial } from '@/lib/cms/landing-editorial'
import { SectionHeading } from '@/components/section-heading'

const editionCredits: Record<string, string> = {
  '/fotos/ediciones/utpl-2019-escenario.webp': 'Hult Prize UTPL · 2019',
  '/fotos/ediciones/utpl-2017-proyecto.webp': 'Hult Prize UTPL · 2017',
}

export function GallerySection({ heading, description, photos }: {
  heading: string
  description: string
  photos: LandingEditorial['gallery']
}) {
  // La composición en mosaico corresponde a cuatro fotos; con otra cantidad se usa una cuadrícula uniforme.
  const mosaic = photos.length === 4
  return <section id="galeria" className="bg-[#201d2e] py-12 sm:py-16"><div className="mx-auto max-w-7xl px-5 sm:px-8">
    <SectionHeading title={heading} description={description} />
    <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:auto-rows-[240px]">{photos.map((edition,index) => <figure key={index} className={`photo-reveal photo-card group relative min-h-60 overflow-hidden rounded-md border border-white/10 bg-brand-ink ${mosaic && index === 0 ? 'lg:row-span-2' : mosaic && index === 3 ? 'lg:col-span-2' : ''}`}>
      <Image src={edition.src} alt={edition.alt} unoptimized={!edition.src.startsWith('/')} fill sizes={mosaic && index === 3 ? '(max-width: 639px) 95vw, (max-width: 1023px) 45vw, 66vw' : '(max-width: 639px) 95vw, (max-width: 1023px) 45vw, 33vw'} className="object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transform-none" />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-brand-ink/90 via-transparent to-transparent" />
      <figcaption className="absolute inset-x-0 bottom-0 p-6 text-lg font-semibold text-white">
        {edition.title}
        {edition.description && <p className="mt-1 whitespace-pre-line text-sm font-normal text-white/90">{edition.description}</p>}
        {editionCredits[edition.src] && (
          <a href="/fotos/ediciones/fuentes.txt" className="mt-1 block w-fit py-1.5 text-xs font-normal text-white/80 underline underline-offset-2 hover:text-white">
            {editionCredits[edition.src]}<span className="sr-only"> · fuente y licencia</span>
          </a>
        )}
      </figcaption>
    </figure>)}</div>
  </div></section>
}
