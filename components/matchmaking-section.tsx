'use client'
import { useRef } from 'react'
import Image from 'next/image'
import { UsersRound, ArrowUpRight, X } from 'lucide-react'
import type { LandingEditorial } from '@/lib/cms/landing-editorial'
import { WHATSAPP_GROUP_URL } from '@/lib/public-content'

export function MatchmakingSection({ copy, buttonLabel }: { copy: LandingEditorial['matchmaking'][number]; buttonLabel: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  return <section id="matchmaking" className="bg-brand-ink py-12 sm:py-16"><div className="mx-auto max-w-7xl px-5 sm:px-8">
      <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between"><div className="w-full max-w-xl text-center"><h2 className="text-pretty text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl">{copy.title}</h2><p className="mt-4 leading-relaxed text-white/70">{copy.description}</p><button type="button" onClick={() => dialog.current?.showModal()} className="mt-7 inline-flex min-h-16 items-center justify-center gap-3 rounded-md bg-brand-pink px-9 py-4 text-lg font-semibold text-brand-ink hover:bg-brand-pink-2"><UsersRound className="size-5" aria-hidden="true" />{buttonLabel}<ArrowUpRight className="size-5" aria-hidden="true" /></button></div>
        <div className="photo-reveal relative aspect-[4/3] w-full overflow-hidden rounded-md lg:w-96 lg:shrink-0"><Image src={copy.src} alt={copy.alt} unoptimized={!copy.src.startsWith('/')} fill sizes="(max-width: 1023px) 85vw, 384px" className="object-cover" /></div>
      </div>
    <dialog ref={dialog} aria-labelledby="whatsapp-title" className="m-auto w-[calc(100%-2.5rem)] max-w-lg rounded-lg border border-white/20 bg-[#201d2e] p-7 text-white backdrop:bg-black/70"><div className="flex items-start justify-between gap-4"><h2 id="whatsapp-title" className="text-2xl font-semibold">Conecta con la comunidad.</h2><button type="button" onClick={() => dialog.current?.close()} aria-label="Cerrar información del grupo" className="flex size-11 shrink-0 items-center justify-center rounded border border-white/20"><X className="size-5" /></button></div>
      {WHATSAPP_GROUP_URL ? <><p className="mt-5 leading-relaxed text-white/70">El grupo de WhatsApp es un espacio para conocer participantes y formar equipo. Al abrirlo, continuarás en una plataforma externa.</p><a href={WHATSAPP_GROUP_URL} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex min-h-12 items-center gap-3 rounded-md bg-brand-pink px-5 font-semibold text-brand-ink">Abrir grupo de WhatsApp<ArrowUpRight className="size-5" aria-hidden="true" /><span className="sr-only"> (abre en una pestaña nueva)</span></a></> : <p className="mt-5 leading-relaxed text-white/70">El enlace oficial del grupo se publicará próximamente. Mientras tanto, puedes revisar los requisitos y las preguntas frecuentes de la convocatoria.</p>}
    </dialog>
  </div></section>
}
