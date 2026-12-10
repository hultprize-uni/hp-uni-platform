'use client'
import Image from 'next/image'
import Link from 'next/link'
import { useRef, useState } from 'react'
import { X } from 'lucide-react'
import { SectionHeading } from '@/components/section-heading'
import { LOCAL_PHASES } from '@/lib/site-config'

export function StagesSection({ detailed = false }: { detailed?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [selected, setSelected] = useState<(typeof LOCAL_PHASES)[number]>(LOCAL_PHASES[0])
  function showPhase(phase: (typeof LOCAL_PHASES)[number]) { setSelected(phase); dialog.current?.showModal() }
  return <section id="cronograma" className="bg-brand-navy/25 py-12 sm:py-16"><div className="mx-auto max-w-7xl px-5 sm:px-8">
    <SectionHeading title="Tu camino a la final." description="Cuatro etapas. Fechas por confirmar." />
    <ol className="journey-track relative mt-10 grid lg:grid-cols-4">
      {LOCAL_PHASES.map((phase, index) => (
        <li key={phase.key} className="journey-step group relative flex min-w-0 flex-col items-center text-center lg:px-3">
          <span className="journey-node relative z-10 flex size-11 items-center justify-center rounded-full border-2 border-brand-pink bg-[#1b1822] text-base font-bold tabular-nums text-white transition-colors group-focus-within:bg-brand-pink group-focus-within:text-brand-ink group-hover:bg-brand-pink group-hover:text-brand-ink" aria-hidden="true">{index + 1}</span>
          <p className="mt-4 text-sm font-medium text-brand-pink-3">{phase.dateRange}</p>
          <div className="photo-reveal relative mt-4 aspect-[16/10] w-full max-w-sm overflow-hidden rounded-md border border-white/10 bg-brand-ink transition-colors group-focus-within:border-brand-pink group-hover:border-brand-pink"><Image src={phase.image} alt="" fill sizes="(max-width: 1023px) 384px, 25vw" className="object-cover" /></div>
          <h3 className="mt-5 text-balance text-xl font-semibold text-white transition-colors group-focus-within:text-brand-pink-3 group-hover:text-brand-pink-3">{phase.title}</h3>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/65">{phase.body}</p>
          {detailed
            ? <p className="mt-4 max-w-sm text-pretty text-sm leading-relaxed text-white/65">{phase.details}</p>
            : <button type="button" onClick={() => showPhase(phase)} className="mt-3 min-h-11 text-sm font-medium text-brand-pink-3 hover:text-white">Ver detalles de {phase.phase.toLowerCase()}</button>}
        </li>
      ))}
    </ol>
    {!detailed && <Link href="/cronograma" className="mx-auto mt-9 flex min-h-12 w-fit items-center justify-center rounded-md border border-white/25 px-5 text-sm font-medium text-white hover:bg-white/5">Ver cronograma completo</Link>}
    <dialog ref={dialog} aria-labelledby="phase-title" className="m-auto w-[calc(100%-2.5rem)] max-w-lg rounded-lg border border-white/20 bg-[#201d2e] p-7 text-white backdrop:bg-black/70"><div className="flex items-start justify-between gap-4"><h2 id="phase-title" className="text-2xl font-semibold">{selected.title}</h2><button type="button" onClick={() => dialog.current?.close()} aria-label="Cerrar detalles de la etapa" className="flex size-11 shrink-0 items-center justify-center rounded border border-white/20"><X className="size-5" /></button></div><p className="mt-4 text-sm text-brand-pink-3">{selected.phase} · {selected.dateRange}</p><p className="mt-4 leading-relaxed text-white/75">{selected.details}</p></dialog>
  </div></section>
}
