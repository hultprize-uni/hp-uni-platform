import Image from 'next/image'
import { SectionHeading } from '@/components/section-heading'

const EDITIONS = [
  { src: '/fotos/proyecto-1.webp', alt: 'Un participante presenta una propuesta ante el público', title: 'Compartir' },
  { src: '/fotos/ediciones/utpl-2019-escenario.webp', alt: 'Estudiantes observan una presentación desde el auditorio de Hult Prize', title: 'Aprender', edition: 'Hult Prize UTPL · 2019' },
  { src: '/fotos/proyecto-3.webp', alt: 'Una participante presenta su propuesta frente al público', title: 'Proponer' },
  { src: '/fotos/ediciones/utpl-2017-proyecto.webp', alt: 'Un equipo universitario presenta su propuesta junto a una pantalla durante Hult Prize', title: 'Conectar', edition: 'Hult Prize UTPL · 2017' },
]

const UTPL_ARCHIVE = [
  { id: '39175626722', title: 'Presentación de 2017' },
  { id: '39175627742', title: 'Equipo de 2017' },
  { id: '39175630372', title: 'Proyecto de 2017' },
  { id: '49243082981', title: 'Equipo en el escenario' },
  { id: '49242611103', title: 'Público de 2019' },
  { id: '49243298677', title: 'Auditorio de 2019' },
  { id: '49242614428', title: 'Estudiantes de 2019' },
]

export function GallerySection() {
  return <section id="galeria" className="bg-[#201d2e] py-12 sm:py-16"><div className="mx-auto max-w-7xl px-5 sm:px-8">
    <SectionHeading title="Así se vive Hult Prize." description="Fotos de la UNI y de otras ediciones del concurso." />
    <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:grid-rows-[240px_240px]">{EDITIONS.map((edition,index) => <figure key={edition.src} className={`photo-reveal photo-card group relative min-h-60 overflow-hidden rounded-md border border-white/10 bg-brand-ink ${index === 0 ? 'lg:row-span-2' : index === 3 ? 'lg:col-span-2' : ''}`}>
      <Image src={edition.src} alt={edition.alt} fill sizes={index === 3 ? '(max-width: 639px) 95vw, (max-width: 1023px) 45vw, 66vw' : '(max-width: 639px) 95vw, (max-width: 1023px) 45vw, 33vw'} className="object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transform-none" />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-brand-ink/90 via-transparent to-transparent" /><figcaption className="absolute inset-x-0 bottom-0 p-6 text-lg font-semibold text-white">{edition.title}{edition.edition && <span className="block text-xs font-normal text-white/80">{edition.edition}</span>}</figcaption>
    </figure>)}</div>
    <details className="mt-5 text-xs leading-relaxed text-white/70">
      <summary className="w-fit cursor-pointer py-2 hover:text-white">Créditos de las fotos de otras ediciones</summary>
      <ul className="mt-2 space-y-2">
        <li>
          Hult Prize UTPL, Dirección de Comunicación UTPL ({' '}
          {UTPL_ARCHIVE.map(({ id, title }, index) => (
            <span key={id}>
              {index > 0 && ', '}
              <a className="underline underline-offset-2" href={`https://www.flickr.com/photo.gne?id=${id}`}>{title}</a>
            </span>
          ))}
          {' '}) · <a className="underline underline-offset-2" href="https://creativecommons.org/licenses/by-nc-sa/2.0/">CC BY-NC-SA 2.0</a>.
        </li>
      </ul>
      <p className="mt-2">Fotos ajustadas de tamaño y encuadre para la página.</p>
    </details>
  </div></section>
}
