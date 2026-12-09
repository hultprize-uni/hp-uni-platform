import type { Metadata } from 'next'
import Link from 'next/link'
import { requireRole } from '@/lib/auth/session'
import { listTimelineEvents } from '@/lib/queries/public'
import { TimelineEditor } from './timeline-editor'

export const metadata: Metadata = { title: 'Hitos del cronograma' }

export default async function AdminTimelinePage() {
  await requireRole('ADMIN')
  const events = await listTimelineEvents()

  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-12 sm:px-8">
      <h1 className="text-3xl font-semibold tracking-tight text-white">Hitos del cronograma</h1>
      <p className="mt-3 text-sm text-white/75">
        Ordena los hitos como quieres que aparezcan en el sitio. Edita los ocho webinars desde{' '}
        <Link href="/admin/bootcamp" className="text-brand-cyan underline underline-offset-4">Bootcamp</Link>.
      </p>
      <TimelineEditor events={events} />
    </main>
  )
}
