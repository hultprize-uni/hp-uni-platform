import Image from 'next/image'
import { ArrowUpRight } from 'lucide-react'
import { publicImageSource } from '@/lib/cms/image-source'
import type { LandingEditorial } from '@/lib/cms/landing-editorial'
import { httpsUrl, initials } from '@/lib/public-content'
import type { OrganizerView } from '@/lib/queries/public'

function Profile({ profile }: { profile: OrganizerView }) {
  const linkedin = httpsUrl(profile.linkedinUrl)
  const photo = publicImageSource(profile.photoUrl)
  const featured = profile.group === 'CAMPUS'
  const content = <>
    <div className={`team-portrait relative mx-auto overflow-hidden rounded-full border-brand-pink bg-brand-ink ${featured ? 'size-56 border-4 ring-4 ring-brand-pink/30 ring-offset-4 ring-offset-brand-ink shadow-[0_0_60px_rgba(236,72,153,0.45)] sm:size-64' : 'size-44 border-[3px] sm:size-48'}`}>{photo ? <Image src={photo} unoptimized={!photo.startsWith('/')} alt={profile.name} fill sizes={featured ? '256px' : '192px'} className="object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none" /> : <span aria-hidden="true" className="grid size-full place-items-center text-5xl font-bold text-brand-pink-3">{initials(profile.name)}</span>}</div>
    <h3 className={`mt-6 px-5 py-2 font-bold leading-tight ${featured ? 'bg-brand-pink text-2xl text-white sm:text-3xl' : 'bg-white text-xl text-[#b50061] sm:text-2xl'}`}>{profile.name}</h3>
    <p className={`mt-3 flex items-center justify-center gap-2 text-balance ${featured ? 'text-lg font-bold text-white' : 'text-base font-medium text-white/90'}`}>{profile.role}{linkedin && <ArrowUpRight aria-hidden="true" className="size-4 shrink-0 text-brand-pink-3" />}</p>
    <span className="mt-2 inline-block text-xs text-white/60">Hult Prize at UNI</span>
  </>
  return <article className={`w-full text-center ${featured ? 'max-w-sm' : 'max-w-xs'}`}>{linkedin ? <a className="group block rounded-sm focus-visible:outline-brand-pink" href={linkedin} target="_blank" rel="noopener noreferrer" aria-label={`${profile.name}, ${profile.role}. Ver LinkedIn (abre en una pestaña nueva)`}>{content}</a> : content}</article>
}

export function TeamSection({ organizers, content, email }: { organizers: OrganizerView[]; content: LandingEditorial['home']; email: string }) {
  const campus = organizers.filter(profile => profile.group === 'CAMPUS')
  const directors = organizers.filter(profile => profile.group === 'AREA')
  return <section id="equipo" className="team-showcase py-12 sm:py-16"><div className="relative mx-auto max-w-7xl px-5 sm:px-8">
    {organizers.length > 0 && <><div className="py-5 text-center"><h2 className="w-full text-pretty text-3xl font-semibold tracking-tight text-brand-pink sm:text-4xl lg:text-5xl">{content.teamHeading}</h2><p className="mt-3 text-xl font-bold text-white sm:text-2xl">{content.teamIntro}</p></div>
    <div className="mt-10 flex flex-wrap justify-center gap-x-16 gap-y-10 sm:mt-12">{campus.map(profile => <Profile key={profile.id} profile={profile} />)}</div>
    <div className="mt-12 flex flex-wrap justify-center gap-x-16 gap-y-10">{directors.map(profile => <Profile key={profile.id} profile={profile} />)}</div></>}
    <div id="contacto" className="mt-9 border-t border-white/10 pt-7 text-center"><h3 className="text-xl font-semibold text-white">{content.contactHeading}</h3><p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-white/65">{content.contactIntro} {email ? <>También puedes escribirnos a <a className="break-all text-brand-pink-3 underline underline-offset-4" href={`mailto:${email}`}>{email}</a>.</> : 'El correo y los canales oficiales de la edición se anunciarán próximamente.'}</p></div>
  </div></section>
}
