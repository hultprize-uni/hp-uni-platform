import type { Metadata } from 'next'
import Image from 'next/image'
import { connection } from 'next/server'
import { ArrowUpRight, Handshake, Megaphone, Trophy, Users } from 'lucide-react'
import { PartnersSection } from '@/components/partners-section'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { FINALISTS, GRAND_FINALISTS } from '@/lib/admin/scoring'
import { getRegistrationHref } from '@/lib/public-content'
import { getHomeContent, listPartners } from '@/lib/queries/public'
import { CONTACT_CHANNELS } from '@/lib/site-config'

export const metadata: Metadata = {
  title: 'Sponsors | Hult Prize at UNI',
  description: 'Empresas y organizaciones que apoyan las ideas de los estudiantes de la UNI en Hult Prize.',
}

const REASONS = [
  { icon: Users, title: 'Talento joven', text: 'Acceso directo a equipos de estudiantes que trabajan en problemas reales durante meses.' },
  { icon: Megaphone, title: 'Visibilidad', text: 'Presencia de marca en la web, los eventos y las presentaciones de la competencia.' },
  { icon: Handshake, title: 'Impacto compartido', text: 'Apoyo a emprendimientos que buscan resolver desafíos sociales y ambientales.' },
] as const

export default async function SponsorsPage() {
  await connection()
  const [home, partners] = await Promise.all([getHomeContent(), listPartners()])
  const registrationHref = getRegistrationHref(home)
  const email = CONTACT_CHANNELS.email
  const subject = encodeURIComponent('Quiero apoyar Hult Prize at UNI')

  return (
    <>
      <SiteHeader registrationHref={registrationHref} registrationLabel={home?.headerCtaLabel} />
      <a href="#contenido" className="skip-link">Saltar al contenido</a>
      <main id="contenido" tabIndex={-1} className="pb-16 pt-16">
        <section className="relative isolate overflow-hidden border-b border-white/10">
          <Image src="/fotos/hero-2.webp" alt="" fill preload sizes="100vw" className="-z-20 object-cover opacity-40" />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-linear-to-b from-brand-ink/60 via-brand-ink/80 to-brand-ink" />
          <div className="mx-auto max-w-5xl px-5 py-20 text-center sm:px-8 sm:py-28">
            <p className="text-sm font-semibold text-brand-pink-3">Sponsors</p>
            <h1 className="mt-3 text-balance text-4xl font-bold leading-[1.05] tracking-tight text-white sm:text-6xl">
              Las empresas que apuestan por las ideas de la UNI
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-pretty text-base leading-relaxed text-white/75 sm:text-lg">
              Hult Prize at UNI reúne a estudiantes que convierten un problema real en un emprendimiento. Quienes nos apoyan hacen posible cada etapa, del bootcamp a la final.
            </p>
            <dl className="mx-auto mt-10 grid max-w-xl grid-cols-2 gap-px overflow-hidden rounded border border-white/10 bg-white/10">
              <div className="bg-brand-ink/80 px-5 py-5">
                <dt className="text-sm text-white/65">Equipos a semifinal</dt>
                <dd className="mt-1 text-4xl font-bold tabular-nums text-white">{FINALISTS}</dd>
              </div>
              <div className="bg-brand-ink/80 px-5 py-5">
                <dt className="text-sm text-white/65">Equipos a la final</dt>
                <dd className="mt-1 text-4xl font-bold tabular-nums text-white">{GRAND_FINALISTS}</dd>
              </div>
            </dl>
          </div>
        </section>

        <PartnersSection partners={partners} />

        <section aria-labelledby="por-que" className="mx-auto mt-16 max-w-6xl px-5 sm:mt-20 sm:px-8">
          <h2 id="por-que" className="text-center text-3xl font-bold tracking-tight text-white sm:text-4xl">Por qué participar</h2>
          <ul className="mt-8 grid gap-4 md:grid-cols-3">
            {REASONS.map(({ icon: Icon, title, text }) => (
              <li key={title} className="rounded border border-white/10 bg-white/[0.04] p-6 transition-colors hover:border-brand-pink/40">
                <Icon aria-hidden="true" className="size-6 text-brand-pink-3" />
                <h3 className="mt-4 text-lg font-semibold text-white">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-white/70">{text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="conversemos" className="mx-auto mt-16 max-w-4xl px-5 sm:mt-20 sm:px-8">
          <div className="rounded border border-brand-pink/30 bg-linear-to-br from-brand-pink/15 via-brand-ink to-brand-cyan/10 p-8 text-center sm:p-12">
            <Trophy aria-hidden="true" className="mx-auto size-8 text-brand-pink-3" />
            <h2 id="conversemos" className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">Conversemos sobre tu marca</h2>
            <p className="mx-auto mt-3 max-w-xl text-white/75">
              Cuéntanos qué buscas y armamos una propuesta de participación a la medida.
            </p>
            {email ? (
              <a
                href={`mailto:${email}?subject=${subject}`}
                className="mt-7 inline-flex min-h-12 items-center gap-2 bg-brand-pink px-6 py-2 font-semibold text-brand-ink transition-colors hover:bg-brand-pink-2"
              >
                Escribir al equipo <ArrowUpRight size={18} aria-hidden="true" />
              </a>
            ) : (
              <p className="mt-7 text-sm text-white/70">El correo de contacto se publicará próximamente.</p>
            )}
          </div>
        </section>
      </main>
      <SiteFooter registrationHref={registrationHref} heading={home?.footerHeading} registrationLabel={home?.footerCtaLabel} />
    </>
  )
}
