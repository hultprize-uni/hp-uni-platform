import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SectionHeading } from '@/components/section-heading'
import { SustainableGoalsExplorer } from '@/components/sustainable-goals-explorer'
import type { PastWinnerView } from '@/lib/queries/public'

const REQUIREMENTS = [
  {
    photo: '/fotos/DSC05426.webp', alt: 'Participantes reunidos en la UNI',
    title: 'Equipos de 1 a 4 personas',
    body: 'Participa solo o con hasta tres personas más.',
  },
  {
    photo: '/fotos/hero-4.webp', alt: 'Estudiantes en el auditorio de la UNI',
    title: 'Mínimo 1 estudiante UNI',
    body: 'Al menos una persona matriculada en la UNI.',
  },
]

export function RequirementsSection({ registrationHref, projectExample }: {
  registrationHref: string | null
  projectExample?: Pick<PastWinnerView, 'teamName' | 'description'>
}) {
  return (
    <section id="requisitos" className="bg-brand-navy/25 py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-8">
        <SectionHeading
          eyebrow="Requisitos de participación"
          title="Lo que necesitas."
          description="Revisa las bases oficiales antes de postular."
        />

        <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,4fr)_minmax(0,5fr)]">
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
            {REQUIREMENTS.map((req) => (
              <li key={req.title} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] overflow-hidden border border-white/10 bg-white/[0.03] sm:grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                <div className="relative min-h-32 overflow-hidden bg-brand-ink sm:aspect-video lg:aspect-auto">
                  <Image src={req.photo} alt={req.alt} fill sizes="(max-width: 639px) 40vw, (max-width: 1023px) 47vw, 240px" className="object-cover" />
                </div>
                <div className="flex min-w-0 flex-col justify-center p-4 sm:p-5">
                  <h3 className="text-lg font-semibold leading-tight text-white">{req.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/75">{req.body}</p>
                </div>
              </li>
            ))}
          </ul>

          <section id="ods" aria-labelledby="ods-title" className="bg-linear-to-br from-[#18303d] via-[#1d232c] to-[#251c28] border border-white/15 p-5 sm:p-7">
            <h3 id="ods-title" className="text-balance text-2xl font-bold tracking-tight text-white sm:text-3xl">
              ¿Qué problema te gustaría resolver?
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-white/80">Tu propuesta debe contribuir a los Objetivos de Desarrollo Sostenible.</p>
            <SustainableGoalsExplorer />
            {projectExample && (
              <div className="mt-5 border-l-2 border-brand-pink pl-4">
                <p className="text-sm leading-relaxed text-white/85">
                  <Link href="/#ganadores" className="mr-1 font-bold text-brand-pink-3 underline underline-offset-4 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4">{projectExample.teamName}</Link>{' '}
                  {projectExample.description}
                </p>
              </div>
            )}
          </section>
        </div>

        {registrationHref && <div className="mt-8 flex flex-col items-center gap-5 text-center rounded-lg border border-brand-pink/30 bg-brand-pink/10 p-7">
          <p className="text-lg font-medium text-white">
            ¿Listo para empezar?
          </p>
          <Button
            render={<Link href={registrationHref} />}
            nativeButton={false}
            size="lg"
            className="min-h-16 w-full max-w-sm shrink-0 bg-brand-pink px-10 py-4 text-lg font-bold text-brand-ink hover:bg-brand-pink-2"
          >
            Inscribir Equipo
            <ArrowRight className="size-5" aria-hidden="true" />
          </Button>
        </div>}
      </div>
    </section>
  )
}
