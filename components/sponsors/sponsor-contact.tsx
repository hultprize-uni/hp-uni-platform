import Image from 'next/image'
import { ArrowUpRight, Mail } from 'lucide-react'
import { TEAM_PROFILES, httpsUrl } from '@/lib/public-content'
import { sponsorMailto } from '@/lib/sponsorship'

// Responsables de alianzas; sus datos provienen de los perfiles validados del equipo.
const CONTACT_IDS = ['diego-lopez', 'renato-gutierrez']

export function SponsorContact({ email }: { email: string }) {
  const people = CONTACT_IDS.flatMap(id => TEAM_PROFILES.find(profile => profile.id === id) ?? [])

  return (
    <section id="conversemos" aria-labelledby="conversemos-titulo" className="mx-auto max-w-7xl px-5 pb-16 pt-4 sm:px-8 sm:pb-20">
      <div className="sponsor-gradient grid items-center gap-9 rounded-md p-6 sm:p-10 lg:grid-cols-[1.2fr_1fr] lg:p-14">
        <div>
          <h2 id="conversemos-titulo" className="text-balance text-3xl font-bold leading-tight tracking-tight text-white sm:text-5xl">Conversemos sobre tu marca</h2>
          <p className="mt-4 max-w-md text-pretty text-lg leading-relaxed text-white">Cuéntanos qué buscas y armamos un paquete a tu medida.</p>
          {email ? (
            <a href={sponsorMailto(email)} className="mt-7 inline-flex min-h-14 max-w-full items-center gap-3 rounded-md bg-brand-ink px-5 py-3 font-semibold text-white transition-colors hover:bg-black focus-visible:outline-white">
              <Mail aria-hidden="true" className="size-5 shrink-0 text-brand-pink-3" />
              <span className="min-w-0 wrap-break-word">{email}</span>
              <span className="sr-only"> (escribir al equipo)</span>
            </a>
          ) : (
            <p className="mt-7 font-medium text-white">Escríbenos por LinkedIn; el correo de contacto se publicará próximamente.</p>
          )}
        </div>
        <ul className="grid gap-3">
          {people.map(person => {
            const linkedin = httpsUrl(person.linkedin)
            const content = (
              <>
                <Image src={person.photo} alt="" width={112} height={112} className="size-14 shrink-0 rounded-full object-cover" />
                <span className="min-w-0">
                  <span className="block font-semibold text-white">{person.name}</span>
                  <span className="block text-sm text-white/75">{person.role}</span>
                </span>
              </>
            )
            return (
              <li key={person.id}>
                {linkedin ? (
                  <a href={linkedin} target="_blank" rel="noopener noreferrer" className="group flex min-h-20 items-center gap-4 rounded-md bg-brand-ink p-3 pr-5 transition-colors hover:bg-black focus-visible:outline-white">
                    {content}
                    <ArrowUpRight aria-hidden="true" className="ml-auto size-5 shrink-0 text-brand-pink-3 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                    <span className="sr-only">en LinkedIn (abre en una pestaña nueva)</span>
                  </a>
                ) : <div className="flex min-h-20 items-center gap-4 rounded-md bg-brand-ink p-3 pr-5">{content}</div>}
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
