'use client'

import { useState, useTransition, type FormEvent } from 'react'
import { updateHomeContentAction } from '@/lib/actions/admin/cms'
import type { ActionResult } from '@/lib/actions/types'
import type { HomeContent } from '@/lib/validations/cms-schema'

type TextKey = keyof Omit<HomeContent, 'registrationOpen'>
type Field = { name: TextKey; label: string; limit: number; multiline?: boolean }

const groups: { title: string; fields: Field[] }[] = [
  {
    title: 'Portada e inscripción',
    fields: [
      { name: 'heroTitle', label: 'Título principal', limit: 120 },
      { name: 'heroSubtitle', label: 'Subtítulo', limit: 300, multiline: true },
      { name: 'ctaLabel', label: 'Botón principal', limit: 40 },
      { name: 'ctaHref', label: 'Destino de los botones de inscripción', limit: 500 },
      { name: 'matchmakingLabel', label: 'Botón de búsqueda de equipo', limit: 40 },
      { name: 'headerCtaLabel', label: 'Botón de inscripción del menú', limit: 40 },
    ],
  },
  {
    title: 'Presentación de Hult Prize',
    fields: [
      { name: 'aboutHeading', label: 'Título de la presentación', limit: 120 },
      { name: 'aboutText', label: 'Descripción', limit: 2000, multiline: true },
      { name: 'aboutCtaLabel', label: 'Botón que lleva al cronograma', limit: 60 },
    ],
  },
  {
    title: 'Cierre de la página',
    fields: [
      { name: 'footerHeading', label: 'Mensaje de cierre', limit: 160, multiline: true },
      { name: 'footerCtaLabel', label: 'Botón de inscripción del cierre', limit: 40 },
    ],
  },
]

const inputClass = 'w-full border border-white/25 bg-brand-ink px-3 py-2 text-white'

export function HomeTextEditor({ values, version }: { values: HomeContent; version: string }) {
  const [result, setResult] = useState<ActionResult>()
  const [pending, startTransition] = useTransition()

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const text = Object.fromEntries(groups.flatMap(group =>
      group.fields.map(({ name }) => [name, String(data.get(name) ?? '')]),
    )) as Record<TextKey, string>

    startTransition(async () => {
      setResult(await updateHomeContentAction({ ...text, registrationOpen: data.has('registrationOpen') }, version))
    })
  }

  return (
    <form onSubmit={save} className="mt-8 space-y-7">
      {groups.map(({ title, fields }) => (
        <fieldset key={title} disabled={pending} className="grid gap-4 border border-white/15 p-5 sm:grid-cols-2">
          <legend className="px-2 font-semibold text-white">{title}</legend>
          {fields.map(({ name, label, limit, multiline }) => {
            const error = result?.errors?.[name]?.[0]
            const props = {
              name,
              required: true,
              maxLength: limit,
              defaultValue: values[name],
              className: inputClass,
              'aria-invalid': error ? true : undefined,
              'aria-describedby': error ? name + '-error' : undefined,
            }
            return (
              <label key={name} className={multiline ? 'grid gap-2 text-sm sm:col-span-2' : 'grid gap-2 text-sm'}>
                {label}
                {multiline ? <textarea {...props} rows={3} /> : <input {...props} />}
                {error && <span id={name + '-error'} className="text-brand-pink-3">{error}</span>}
              </label>
            )
          })}
          {title === 'Portada e inscripción' && (
            <label className="flex min-h-11 items-center gap-3 text-sm sm:col-span-2">
              <input type="checkbox" name="registrationOpen" defaultChecked={values.registrationOpen} className="size-4 accent-brand-pink" />
              Mostrar los botones de inscripción
            </label>
          )}
        </fieldset>
      ))}
      {result && <p role={result.success ? 'status' : 'alert'} className={result.success ? 'text-sm text-brand-cyan' : 'text-sm text-brand-pink-3'}>{result.message}</p>}
      <button type="submit" disabled={pending} className="min-h-11 bg-brand-pink px-5 font-semibold text-brand-ink disabled:opacity-60">
        {pending ? 'Guardando…' : 'Guardar textos y botones'}
      </button>
    </form>
  )
}
