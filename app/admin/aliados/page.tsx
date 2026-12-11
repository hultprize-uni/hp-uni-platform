import { requireRole } from '@/lib/auth/session'
import { listPartners } from '@/lib/queries/public'
import { PartnersEditor } from './partners-editor'

export default async function AdminPartnersPage() {
  await requireRole('ADMIN')
  const partners = await listPartners({ includeExamples: true })

  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-12 sm:px-8">
      <h1 className="text-3xl font-semibold text-white">Aliados</h1>
      <p className="mt-3 text-sm text-white/75">Gestiona los patrocinadores y comunidades que aparecen en la landing.</p>
      <PartnersEditor partners={partners} />
    </main>
  )
}
