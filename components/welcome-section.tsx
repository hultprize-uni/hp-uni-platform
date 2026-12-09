import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
const POINTS = [
  { title: 'Busco equipo', href: '/#matchmaking', photo: 'utpl-2017-equipo', alt: 'Dos participantes juntos durante Hult Prize en la UTPL' },
  { title: 'Quiero aprender', href: '/bootcamp', photo: 'utpl-2019-audiencia', alt: 'Estudiantes en el público de Hult Prize en la UTPL' },
]
export function WelcomeSection({ registrationHref }: { registrationHref: string | null }) {
  const points = registrationHref
    ? [{ title: 'Tengo una idea', href: registrationHref, photo: 'utpl-2019-ideas', alt: 'Cuatro participantes presentan su idea en el escenario de Hult Prize en la UTPL' }, ...POINTS]
    : POINTS
  return <section aria-labelledby="welcome-title" className="border-y border-white/10 bg-brand-ink py-7"><div className="mx-auto max-w-7xl px-5 sm:px-8"><h2 id="welcome-title" className="text-xl font-semibold text-white">¿Por dónde empiezas?</h2><div className={registrationHref ? 'mt-5 grid gap-4 md:grid-cols-3' : 'mt-5 grid gap-4 md:grid-cols-2'}>{points.map(point => <Link key={point.title} href={point.href} className="photo-card group relative aspect-[16/9] overflow-hidden rounded-md border border-white/15"><Image src={`/fotos/ediciones/${point.photo}.webp`} alt={point.alt} fill sizes="(max-width: 767px) 90vw, 33vw" className="object-cover"/><div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent"/><div className="absolute inset-x-0 bottom-0 flex items-center justify-between p-5"><h3 className="text-xl font-semibold text-white">{point.title}</h3><ArrowUpRight aria-hidden="true" className="card-arrow size-6 text-brand-pink-3"/></div></Link>)}</div></div></section>
}
