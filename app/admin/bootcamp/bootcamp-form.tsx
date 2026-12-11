'use client'

import { useActionState, useState } from 'react'
import { updateBootcampAction } from '@/lib/actions/admin/bootcamp'
import { BOOTCAMP_MODULES, MAX_BOOTCAMP_SESSIONS, type BootcampDetails, type BootcampSession } from '@/lib/cms/bootcamp'

const input = 'w-full border border-white/25 bg-brand-ink px-3 py-2 text-white'
const control = 'min-h-11 border border-white/25 px-3 text-sm text-white hover:bg-white/10 disabled:opacity-45'
const saveButton = 'min-h-11 bg-brand-pink px-5 font-semibold text-brand-ink disabled:opacity-60'

export function BootcampForm({ details, version }: { details: BootcampDetails; version: string }) {
  const [error, save, pending] = useActionState(updateBootcampAction, '')
  const [sessions, setSessions] = useState(details.sessions)

  function update(id: string, patch: Partial<BootcampSession>) {
    setSessions(current => current.map(session => session.id === id ? { ...session, ...patch } : session))
  }

  function add(module: BootcampSession['module']) {
    const session = { id: crypto.randomUUID(), module, date: '', title: '', description: '', speakers: '' }
    setSessions(current => [...current, session])
  }

  function move(id: string, neighbor: string) {
    setSessions(current => {
      const from = current.findIndex(session => session.id === id)
      const to = current.findIndex(session => session.id === neighbor)
      const next = [...current]
      next[from] = current[to]
      next[to] = current[from]
      return next
    })
  }

  return (
    <form action={save} className="mt-8">
      <input type="hidden" name="version" value={version} />
      <input type="hidden" name="sessions" value={JSON.stringify(sessions)} />
      <fieldset disabled={pending} className="space-y-8">
        <label className="grid gap-2 text-sm">
          Enlace de inscripción en Luma
          <input name="lumaUrl" type="url" maxLength={500} placeholder="https://luma.com/…" className={input} defaultValue={details.lumaUrl} />
        </label>
        {BOOTCAMP_MODULES.map(module => {
          const items = sessions.filter(session => session.module === module.id)
          return (
            <section key={module.id} className="space-y-4 border-t border-white/20 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-semibold text-white">{module.title}</h2>
                <button type="button" className={control} disabled={sessions.length >= MAX_BOOTCAMP_SESSIONS}
                  onClick={() => add(module.id)} aria-label={'Añadir sesión en ' + module.title}>
                  Añadir sesión
                </button>
              </div>
              {!items.length && <p className="text-sm text-white/65">Aún no hay sesiones en este bloque.</p>}
              <ol className="space-y-4">
                {items.map((session, index) => (
                  <li key={session.id} className="grid gap-3 border border-white/15 p-4 sm:grid-cols-2">
                    <label className="grid gap-2 text-sm sm:col-span-2">
                      Tema
                      <input className={input} required maxLength={160} value={session.title}
                        onChange={event => update(session.id, { title: event.target.value })} />
                    </label>
                    <label className="grid gap-2 text-sm">
                      Fecha
                      <input className={input} type="date" required value={session.date}
                        onChange={event => update(session.id, { date: event.target.value })} />
                    </label>
                    <label className="grid gap-2 text-sm">
                      Ponentes
                      <input className={input} maxLength={200} value={session.speakers} placeholder="Por confirmar"
                        onChange={event => update(session.id, { speakers: event.target.value })} />
                    </label>
                    <label className="grid gap-2 text-sm sm:col-span-2">
                      Descripción
                      <textarea className={input} maxLength={1000} rows={3} value={session.description}
                        onChange={event => update(session.id, { description: event.target.value })} />
                    </label>
                    <label className="grid gap-2 text-sm">
                      Bloque
                      <select className={input} value={session.module}
                        onChange={event => update(session.id, { module: event.target.value as BootcampSession['module'] })}>
                        {BOOTCAMP_MODULES.map(option => <option key={option.id} value={option.id}>{option.title}</option>)}
                      </select>
                    </label>
                    <div className="flex flex-wrap items-end gap-2">
                      <button type="button" className={control} disabled={index === 0}
                        aria-label={'Subir ' + (session.title || 'sesión')} onClick={() => move(session.id, items[index - 1].id)}>Subir</button>
                      <button type="button" className={control} disabled={index === items.length - 1}
                        aria-label={'Bajar ' + (session.title || 'sesión')} onClick={() => move(session.id, items[index + 1].id)}>Bajar</button>
                      <button type="button" className={control}
                        aria-label={'Quitar ' + (session.title || 'sesión')}
                        onClick={() => setSessions(current => current.filter(item => item.id !== session.id))}>Quitar</button>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )
        })}
        {error && <p role="alert" className="text-sm text-brand-pink-3">{error}</p>}
        <button type="submit" className={saveButton}>{pending ? 'Guardando…' : 'Guardar Bootcamp'}</button>
      </fieldset>
    </form>
  )
}
