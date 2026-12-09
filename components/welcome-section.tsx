import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

const scenes = [
  {
    title: 'Encuentra tu equipo',
    description: 'Conoce a otros estudiantes y reúne habilidades para tu proyecto.',
    href: '/#matchmaking',
    photo: '/fotos/DSC05426.webp',
    alt: 'Tres participantes juntos en el auditorio de Hult Prize at UNI',
    colors: 'from-[#471d35] via-[#2b1b29] to-brand-ink',
  },
  {
    title: 'Desarrolla tu idea',
    description: 'Valida tu propuesta y ponla a prueba en el Bootcamp.',
    href: '/bootcamp',
    photo: '/fotos/DSC05379.webp',
    alt: 'Estudiantes atentos a una presentación de Hult Prize at UNI',
    colors: 'from-[#173a49] via-[#192831] to-brand-ink',
  },
  {
    title: 'Presenta tu pitch',
    description: 'Conoce cuándo podrá tu equipo presentar su solución ante el jurado.',
    href: '/cronograma#final-heading',
    photo: '/fotos/proyecto-4.webp',
    alt: 'Un estudiante presenta el proyecto de su equipo en Hult Prize at UNI',
    colors: 'from-[#402039] via-[#281b2b] to-brand-ink',
  },
]

export function WelcomeSection() {
  return (
    <section id="recorrido" aria-labelledby="welcome-title" className="border-y border-white/10 bg-brand-ink py-10 sm:py-14">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <h2 id="welcome-title" className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
          De la idea al pitch
        </h2>
        <ol className="mt-6 grid gap-3 md:grid-cols-3 md:gap-4">
          {scenes.map(scene => (
            <li key={scene.href}>
              <Link href={scene.href} className="group grid h-full grid-cols-[minmax(0,2fr)_minmax(0,3fr)] overflow-hidden border border-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white md:grid-cols-1 md:grid-rows-[auto_1fr]">
                <div className="relative min-h-32 overflow-hidden bg-brand-navy md:aspect-[16/9]">
                  <Image
                    src={scene.photo}
                    alt={scene.alt}
                    fill
                    sizes="(max-width: 767px) 40vw, (max-width: 1279px) 32vw, 400px"
                    className="object-cover object-[50%_38%] motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105"
                  />
                </div>
                <div className={`flex min-w-0 flex-col justify-between gap-3 bg-linear-to-br px-4 py-4 text-white sm:px-5 md:gap-4 md:p-5 ${scene.colors}`}>
                  <div>
                    <h3 className="text-lg font-bold leading-tight tracking-tight sm:text-xl lg:text-2xl">{scene.title}</h3>
                    <p className="mt-2 text-sm leading-snug text-white/90">{scene.description}</p>
                  </div>
                  <ArrowRight aria-hidden="true" className="size-5 self-end motion-safe:transition-transform motion-safe:group-hover:translate-x-1 md:size-6" />
                </div>
              </Link>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
