'use client'

import { useState, useTransition, type FormEvent } from 'react'
import {
  createTimelineEventAction,
  deleteTimelineEventAction,
  reorderTimelineEventsAction,
  updateTimelineEventAction,
} from '@/lib/actions/admin/cms'
import type { ActionResult } from '@/lib/actions/types'
import type { TimelineEventView } from '@/lib/queries/public'

const inputClass = 'w-full border border-white/25 bg-brand-ink px-3 py-2 text-white'
const buttonClass = 'min-h-11 border border-white/25 px-3 text-sm font-medium text-white hover:bg-white/10 disabled:opacity-45'
const primaryClass = 'min-h-11 bg-brand-pink px-4 text-sm font-semibold text-brand-ink disabled:opacity-60'
const dates = new Intl.DateTimeFormat('es-PE', { dateStyle: 'long', timeZone: 'UTC' })

function TimelineForm({ item, pending, errors, onSave, onCancel }: {
  item?: TimelineEventView
  pending: boolean
  errors?: ActionResult['errors']
  onSave: (data: FormData) => void
  onCancel: () => void
}) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSave(new FormData(event.currentTarget))
  }

  return (
    <form onSubmit={submit} className="border border-white/15 bg-white/5 p-4 sm:p-5">
      <fieldset disabled={pending} className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-4 font-semibold text-white">{item ? 'Editar hito' : 'Nuevo hito'}</legend>
        <label className="grid gap-2 text-sm sm:col-span-2">
          Nombre del hito
          <input name="title" required maxLength={120} defaultValue={item?.title} className={inputClass} />
          {errors?.title && <span className="text-brand-pink-3">{errors.title[0]}</span>}
        </label>
        <label className="grid gap-2 text-sm">
          Fecha de inicio
          <input name="date" type="date" required defaultValue={item?.date.slice(0, 10)} className={inputClass} />
          {errors?.date && <span className="text-brand-pink-3">{errors.date[0]}</span>}
        </label>
        <label className="grid gap-2 text-sm">
          Fecha de fin (opcional)
          <input name="endDate" type="date" defaultValue={item?.endDate?.slice(0, 10)} className={inputClass} />
          {errors?.endDate && <span className="text-brand-pink-3">{errors.endDate[0]}</span>}
        </label>
        <label className="grid gap-2 text-sm sm:col-span-2">
          Descripción
          <textarea name="description" required maxLength={1000} rows={3} defaultValue={item?.description} className={inputClass} />
          {errors?.description && <span className="text-brand-pink-3">{errors.description[0]}</span>}
        </label>
        <label className="flex min-h-11 items-center gap-3 text-sm sm:col-span-2">
          <input type="checkbox" name="isBootcamp" defaultChecked={item?.isBootcamp} className="size-4 accent-brand-pink" />
          Actividad del Bootcamp
        </label>
        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <button type="submit" className={primaryClass}>{pending ? 'Guardando…' : 'Guardar hito'}</button>
          <button type="button" onClick={onCancel} className={buttonClass}>Cancelar</button>
        </div>
      </fieldset>
    </form>
  )
}

export function TimelineEditor({ events }: { events: TimelineEventView[] }) {
  const [editing, setEditing] = useState<string | null>(null)
  const [removing, setRemoving] = useState<string | null>(null)
  const [result, setResult] = useState<ActionResult>()
  const [pending, startTransition] = useTransition()

  function edit(id: string | null) {
    setEditing(id)
    setRemoving(null)
    setResult(undefined)
  }

  function save(data: FormData, id?: string) {
    const payload = {
      title: data.get('title'),
      description: data.get('description'),
      date: data.get('date'),
      endDate: data.get('endDate') || undefined,
      isBootcamp: data.has('isBootcamp'),
    }
    startTransition(async () => {
      const next = await (id ? updateTimelineEventAction(id, payload) : createTimelineEventAction(payload))
      if (next.success) setEditing(null)
      setResult(next)
    })
  }

  function move(index: number, offset: number) {
    const previous = events.map(item => item.id)
    const next = [...previous]
    const target = index + offset
    const id = next[index]
    next[index] = next[target]
    next[target] = id
    startTransition(async () => setResult(await reorderTimelineEventsAction(next, previous)))
  }

  function remove(id: string) {
    startTransition(async () => {
      const next = await deleteTimelineEventAction(id)
      if (next.success) setRemoving(null)
      setResult(next)
    })
  }

  return (
    <div className="mt-7 space-y-5">
      <button type="button" onClick={() => edit('new')} disabled={pending || editing === 'new'} className={primaryClass}>
        Nuevo hito
      </button>
      {result && <p role={result.success ? 'status' : 'alert'} className={result.success ? 'text-sm text-brand-cyan' : 'text-sm text-brand-pink-3'}>{result.message}</p>}
      {editing === 'new' && <TimelineForm pending={pending} errors={result?.errors} onSave={save} onCancel={() => edit(null)} />}
      {!events.length && <p className="text-sm text-white/70">Todavía no hay hitos registrados.</p>}
      <ol className="divide-y divide-white/15 border-y border-white/15">
        {events.map((item, index) => (
          <li key={item.id} className="space-y-4 py-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-semibold text-white">{item.title}</h2>
                <p className="mt-1 text-sm text-white/70">
                  {dates.formatRange(new Date(item.date), new Date(item.endDate ?? item.date))}
                  {item.isBootcamp && ' · Bootcamp'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={pending || editing !== null || removing !== null || index === 0} onClick={() => move(index, -1)} aria-label={'Subir ' + item.title} className={buttonClass}>Subir</button>
                <button type="button" disabled={pending || editing !== null || removing !== null || index === events.length - 1} onClick={() => move(index, 1)} aria-label={'Bajar ' + item.title} className={buttonClass}>Bajar</button>
                <button type="button" disabled={pending || editing === item.id} onClick={() => edit(item.id)} className={buttonClass}>Editar</button>
                <button type="button" disabled={pending || removing === item.id} onClick={() => { edit(null); setRemoving(item.id) }} className={buttonClass}>Eliminar</button>
              </div>
            </div>
            {editing === item.id && <TimelineForm item={item} pending={pending} errors={result?.errors} onSave={data => save(data, item.id)} onCancel={() => edit(null)} />}
            {removing === item.id && (
              <div className="flex flex-wrap items-center gap-3 border border-brand-pink/50 p-3">
                <p className="text-sm text-white">¿Eliminar «{item.title}» del cronograma?</p>
                <button type="button" disabled={pending} onClick={() => remove(item.id)} className={primaryClass}>Confirmar eliminación</button>
                <button type="button" disabled={pending} onClick={() => edit(null)} className={buttonClass}>Cancelar</button>
              </div>
            )}
          </li>
        ))}
      </ol>
    </div>
  )
}
