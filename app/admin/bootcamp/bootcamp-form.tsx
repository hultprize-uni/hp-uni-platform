'use client'

import { useActionState, useState } from 'react'
import { updateBootcampAction } from '@/lib/actions/admin/bootcamp'
import { BOOTCAMP_SESSIONS, formatProgramDate } from '@/lib/competition-program'

export function BootcampForm({ details, version }: {
  details: { lumaUrl: string; speakers: string[] }
  version: string
}) {
  const [error, save, pending] = useActionState(updateBootcampAction, '')
  const [lumaUrl, setLumaUrl] = useState(details.lumaUrl)
  const [speakers, setSpeakers] = useState(details.speakers)
  const inputClass = 'w-full border border-white/25 bg-brand-ink px-3 py-2 text-white placeholder:text-white/50'

  return (
    <form action={save} className="mt-8 space-y-7">
      <input type="hidden" name="version" value={version} />
      <div>
        <label htmlFor="luma-url" className="mb-2 block font-semibold text-white">Enlace de inscripción en Luma</label>
        <input id="luma-url" name="lumaUrl" type="url" maxLength={500} placeholder="https://luma.com/…" className={inputClass} value={lumaUrl} onChange={event => setLumaUrl(event.target.value)} />
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        {BOOTCAMP_SESSIONS.map((session, index) => (
          <div key={session.date}>
            <label htmlFor={`speaker-${index}`} className="mb-2 block text-sm font-semibold text-white">
              {formatProgramDate(session.date)} · {session.title}
            </label>
            <input
              id={`speaker-${index}`}
              name={`speaker-${index}`}
              maxLength={200}
              placeholder="Ponentes por confirmar"
              className={inputClass}
              value={speakers[index]}
              onChange={event => {
                const value = event.target.value
                setSpeakers(names => names.map((name, position) => position === index ? value : name))
              }}
            />
          </div>
        ))}
      </div>
      {error && <p role="alert" className="text-sm text-brand-pink-3">{error}</p>}
      <button type="submit" disabled={pending} className="min-h-11 bg-brand-pink px-5 font-semibold text-brand-ink disabled:opacity-60">
        {pending ? 'Guardando…' : 'Guardar Bootcamp'}
      </button>
    </form>
  )
}
