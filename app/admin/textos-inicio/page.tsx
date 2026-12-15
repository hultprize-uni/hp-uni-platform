import type { Metadata } from 'next'
import { requireRole } from '@/lib/auth/session'
import { DEFAULT_HOME_TEXT, REGISTRATION_URL } from '@/lib/public-content'
import { getHomeContentRecord } from '@/lib/queries/public'
import { HomeTextEditor } from './home-text-editor'

export const metadata: Metadata = { title: 'Textos y botones del inicio' }

export default async function AdminHomeTextPage() {
  await requireRole('ADMIN')
  const { content, version } = await getHomeContentRecord()
  const values = { ...DEFAULT_HOME_TEXT, ctaHref: REGISTRATION_URL, ...content }

  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-12 sm:px-8">
      <h1 className="text-3xl font-semibold tracking-tight text-white">Textos y botones del inicio</h1>
      <p className="mt-3 text-sm text-white/75">Edita el mensaje de portada, la presentación y los botones de la landing.</p>
      <HomeTextEditor values={values} version={version} />
    </main>
  )
}
