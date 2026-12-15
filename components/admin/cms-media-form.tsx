'use client'

import { useState, useTransition, type FormEvent, type ReactNode } from 'react'

export function CmsMediaForm({ action, children, label }: {
  action: (formData: FormData) => Promise<string>
  children: ReactNode
  label: string
}) {
  const [error, setError] = useState('')
  const [pending, startTransition] = useTransition()

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setError('')
    startTransition(async () => {
      setError(await action(data))
    })
  }

  return (
    <form onSubmit={save} className="border border-white/15 bg-white/[0.03] p-5">
      <fieldset disabled={pending} className="space-y-4">
        <legend className="mb-4 font-semibold text-white">{label}</legend>
        {children}
        {error && <p role="alert" className="text-sm text-brand-pink-3">{error}</p>}
        <button type="submit" className="min-h-11 bg-brand-pink px-5 text-sm font-semibold text-brand-ink disabled:opacity-60">
          {pending ? 'Guardando…' : 'Guardar'}
        </button>
      </fieldset>
    </form>
  )
}
