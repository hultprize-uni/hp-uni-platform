'use client'

import { useState } from 'react'
import Image from 'next/image'

// Materiales oficiales en español. https://www.un.org/sustainabledevelopment/es/news/communications-material/
const goals = [
  { number: 1, title: 'Fin de la pobreza', description: 'Reduce la pobreza y mejora el acceso a servicios y oportunidades.' },
  { number: 2, title: 'Hambre cero', description: 'Mejora la alimentación y promueve una agricultura sostenible.' },
  { number: 3, title: 'Salud y bienestar', description: 'Ayuda a prevenir enfermedades y facilita el acceso a cuidados de salud.' },
  { number: 4, title: 'Educación de calidad', description: 'Amplía el acceso a una educación inclusiva y al aprendizaje durante toda la vida.' },
  { number: 5, title: 'Igualdad de género', description: 'Elimina barreras para que mujeres y niñas participen en igualdad de condiciones.' },
  { number: 6, title: 'Agua limpia y saneamiento', description: 'Mejora el acceso al agua segura y cuida el uso de este recurso.' },
  { number: 7, title: 'Energía asequible y no contaminante', description: 'Impulsa soluciones de energía limpia, accesible y eficiente.' },
  { number: 8, title: 'Trabajo decente y crecimiento económico', description: 'Genera oportunidades de empleo digno y promueve una economía sostenible.' },
  { number: 9, title: 'Industria, innovación e infraestructura', description: 'Crea tecnología e infraestructura capaces de responder a las necesidades de más personas.' },
  { number: 10, title: 'Reducción de las desigualdades', description: 'Reduce las barreras que limitan el acceso a oportunidades y servicios.' },
  { number: 11, title: 'Ciudades y comunidades sostenibles', description: 'Mejora la movilidad, la vivienda y la seguridad en las comunidades.' },
  { number: 12, title: 'Producción y consumo responsables', description: 'Reduce residuos y usa mejor los recursos a lo largo de la vida de un producto.' },
  { number: 13, title: 'Acción por el clima', description: 'Reduce emisiones y ayuda a las comunidades a adaptarse al cambio climático.' },
  { number: 14, title: 'Vida submarina', description: 'Protege los océanos y reduce la contaminación que llega al mar.' },
  { number: 15, title: 'Vida de ecosistemas terrestres', description: 'Conserva los bosques, restaura suelos y protege la biodiversidad.' },
  { number: 16, title: 'Paz, justicia e instituciones sólidas', description: 'Facilita el acceso a la justicia y refuerza la confianza en las instituciones.' },
  { number: 17, title: 'Alianzas para lograr los objetivos', description: 'Conecta a organizaciones y comunidades para compartir recursos y resolver problemas en conjunto.' },
]

type Goal = (typeof goals)[number]

function iconPath(goal: Goal) {
  return `/fotos/ods/${String(goal.number).padStart(2, '0')}.webp`
}

export function SustainableGoalsExplorer() {
  const [selected, setSelected] = useState<Goal | null>(null)
  const [hovered, setHovered] = useState<Goal | null>(null)
  const [focused, setFocused] = useState<Goal | null>(null)
  const active = hovered ?? focused ?? selected
  const announced = focused ?? selected

  return (
    <div className="mt-5">
      <div id="ods-detail" className="grid min-h-36 grid-cols-[3rem_minmax(0,1fr)] items-center gap-3 border border-white/15 bg-brand-ink/60 p-3 sm:grid-cols-[4rem_minmax(0,1fr)] sm:gap-4 sm:p-4">
        <Image
          src={active ? iconPath(active) : '/fotos/ods/rueda.png'}
          alt=""
          width={128}
          height={128}
          data-ods
          className={active ? 'size-full max-h-16 object-contain' : 'aspect-square w-full max-w-16 rounded-full object-contain'}
        />
        <div>
          <p className="text-xs font-semibold text-brand-cyan">{active ? 'Objetivo ' + active.number : 'Agenda 2030'}</p>
          <h4 className="mt-1 text-base leading-tight font-semibold text-white">{active?.title ?? 'Objetivos de Desarrollo Sostenible'}</h4>
          <p className="mt-1 text-sm leading-snug text-white/80">
            {active?.description ?? 'Son 17 objetivos para mejorar la vida de las personas, proteger el planeta y promover un desarrollo sostenible.'}
          </p>
        </div>
      </div>
      <span className="sr-only" role="status">{announced ? announced.title + '. ' + announced.description : ''}</span>

      <p className="mt-3 text-xs text-white/75">Elige una tarjeta para explorar su objetivo.</p>
      <ul aria-label="Explora los 17 Objetivos de Desarrollo Sostenible" className="mt-2 grid grid-cols-4 gap-2 min-[430px]:grid-cols-5 sm:grid-cols-6 lg:grid-cols-[repeat(17,minmax(0,1fr))]">
        {goals.map(goal => (
          <li key={goal.number}>
            <button
              type="button"
              aria-label={`${goal.number}. ${goal.title}`}
              aria-controls="ods-detail"
              aria-pressed={selected === goal}
              onPointerEnter={event => { if (event.pointerType === 'mouse') setHovered(goal) }}
              onPointerLeave={() => setHovered(null)}
              onFocus={() => setFocused(goal)}
              onBlur={() => setFocused(null)}
              onClick={() => setSelected(goal)}
              className={`block aspect-square w-full cursor-pointer border p-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white motion-safe:transition motion-safe:hover:-translate-y-0.5 ${active === goal ? 'border-brand-cyan bg-brand-cyan/15' : 'border-white/10 bg-black/20 hover:border-white/60'}`}
            >
              <Image src={iconPath(goal)} alt="" width={128} height={128} data-ods className="size-full object-contain" />
            </button>
          </li>
        ))}
      </ul>
      <a href="https://sdgs.un.org/es/goals" className="mt-2 inline-block py-1.5 text-sm text-white/70 underline underline-offset-4 hover:text-white">Ver los objetivos en la ONU</a>
      <p className="mt-2 text-xs text-white/55">El contenido de esta página no ha sido aprobado por las Naciones Unidas y no refleja las opiniones de la organización, sus funcionarios ni sus Estados Miembros.</p>
    </div>
  )
}
