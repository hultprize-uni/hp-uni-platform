import Image from 'next/image'
import { ArrowUpRight, Mail } from 'lucide-react'
import { publicImageSource } from '@/lib/cms/image-source'
import { httpsUrl, initials } from '@/lib/public-content'
import type { OrganizerView } from '@/lib/queries/public'
import { sponsorMailto } from '@/lib/sponsorship'

type Contact = Pick<OrganizerView, 'name' | 'role' | 'photoUrl' | 'linkedinUrl'>

export function SponsorContact({ email, organizers }: { email: string | null; organizers: OrganizerView[] }) {
  // La foto y el cargo provienen del equipo editado en el CMS; sin foto se muestran las iniciales.
  const profile = (id: string): Contact[] => organizers.filter(person => person.id === id)
  const contacts: Contact[] = [
    ...profile('diego-lopez'),
    { name: 'Saúl Canturín', role: 'Equipo de alianzas', photoUrl: null, linkedinUrl: null },
    ...profile('renato-gutierrez'),
  ]
  return (
    <section id="conversemos" aria-labelledby="conversemos-titulo" className="mx-auto max-w-7xl scroll-mt-20 px-5 pb-16 pt-4 sm:px-8 sm:pb-20">
      <div className="sponsor-gradient grid items-center gap-9 rounded-md p-6 sm:p-10 lg:grid-cols-[1.35fr_1fr] lg:p-14">
        <div>
          <h2 id="conversemos-titulo" className="text-balance text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl xl:text-5xl">Conversemos sobre tu marca</h2>
          <p className="mt-4 max-w-md text-pretty text-lg leading-relaxed text-white">Cuéntanos qué buscas y armamos un paquete a tu medida.</p>
          {email ? (
            <a href={sponsorMailto(email)} className="mt-7 inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-md bg-brand-ink px-5 py-3 font-semibold text-white transition-colors hover:bg-black focus-visible:outline-white sm:w-auto lg:hidden">
              Escribir a alianzas <Mail aria-hidden="true" className="size-5 shrink-0" />
            </a>
          ) : (
            <p className="mt-7 font-medium text-white">Escríbenos por LinkedIn; el correo de contacto se publicará próximamente.</p>
          )}
        </div>
        <ul className="grid gap-3">
          {contacts.map(person => {
            const photo = publicImageSource(person.photoUrl)
            const linkedin = httpsUrl(person.linkedinUrl)
            const href = email ? sponsorMailto(email, { person: person.name }) : linkedin
            const Icon = email ? Mail : ArrowUpRight
            const content = (
              <>
                {photo ? (
                  <Image src={photo} unoptimized={!photo.startsWith('/')} alt="" width={112} height={112} className="size-12 shrink-0 rounded-full object-cover" />
                ) : (
                  <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-pink/25 font-semibold text-brand-pink-3">{initials(person.name)}</span>
                )}
                <span className="min-w-0">
                  <span className="block font-semibold text-white">{person.name}</span>
                  <span className="block text-sm text-white/75">{person.role}</span>
                </span>
              </>
            )
            return (
              <li key={person.name}>
                {href ? (
                  <a href={href} {...(email ? {} : { target: '_blank', rel: 'noopener noreferrer' })} className="flex min-h-18 items-center gap-4 rounded-md bg-brand-ink p-3 pr-5 transition-colors hover:bg-black focus-visible:outline-white">
                    {content}
                    <Icon aria-hidden="true" className="ml-auto size-5 shrink-0 text-white" />
                    <span className="sr-only">{email ? '(escribir un correo)' : 'en LinkedIn (abre en una pestaña nueva)'}</span>
                  </a>
                ) : <div className="flex min-h-18 items-center gap-4 rounded-md bg-brand-ink p-3 pr-5">{content}</div>}
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
