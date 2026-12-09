'use client'

import { useActionState, useState } from 'react'
import { updateBootcampAction } from '@/lib/actions/admin/bootcamp'
import type { BootcampDetails } from '@/lib/cms/bootcamp'
import { BOOTCAMP_SESSIONS } from '@/lib/competition-program'

export function BootcampForm({ details, version }: {
  details: BootcampDetails
  version: string
}) {
  const [error, save, pending] = useActionState(updateBootcampAction, '')
  const [lumaUrl, setLumaUrl] = useState(details.lumaUrl)
  const [speakers, setSpeakers] = useState(details.speakers)
  const [dates, setDates] = useState(details.dates)
  const [topics, setTopics] = useState(details.topics)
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
          <fieldset key={session.label} className="space-y-2">
            <legend className="mb-2 text-sm font-semibold text-white">{session.label}</legend>
            <label htmlFor={`date-${index}`} className="block text-sm">Fecha</label>
            <input id={`date-${index}`} name={`date-${index}`} type="date" required className={inputClass} value={dates[index]} onChange={event => {
              const date = event.target.value
              setDates(values => values.map((value, position) => position === index ? date : value))
            }} />
            <label htmlFor={`topic-${index}`} className="block text-sm">Tema</label>
            <input id={`topic-${index}`} name={`topic-${index}`} required maxLength={160} className={inputClass} value={topics[index]} onChange={event => {
              const topic = event.target.value
              setTopics(values => values.map((value, position) => position === index ? topic : value))
            }} />
            <label htmlFor={`speaker-${index}`} className="block text-sm">Ponentes</label>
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
          </fieldset>
        ))}
      </div>
      {error && <p role="alert" className="text-sm text-brand-pink-3">{error}</p>}
      <button type="submit" disabled={pending} className="min-h-11 bg-brand-pink px-5 font-semibold text-brand-ink disabled:opacity-60">
        {pending ? 'Guardando…' : 'Guardar Bootcamp'}
      </button>
    </form>
  )
}
