import Link from 'next/link'
import { requireRole } from '@/lib/auth/session'
import { getBootcampDetails } from '@/lib/queries/public'
import { BootcampForm } from './bootcamp-form'

export default async function AdminBootcampPage({ searchParams }: PageProps<'/admin/bootcamp'>) {
  await requireRole('ADMIN')
  const [{ details, version }, params] = await Promise.all([getBootcampDetails(), searchParams])

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-12 sm:px-8">
      <Link href="/admin" className="inline-flex min-h-11 items-center text-sm text-white/70 hover:text-white">← Volver a administración</Link>
      <h1 className="mt-4 text-3xl font-semibold text-white">Bootcamp</h1>
      <p className="mt-3 text-sm text-white/75">Agrega los ponentes a medida que se confirmen y publica el enlace oficial de Luma cuando esté listo.</p>
      {params.guardado === '1' && <p className="mt-4 text-sm text-brand-cyan" role="status">Bootcamp actualizado.</p>}
      <BootcampForm key={version} details={details} version={version} />
    </main>
  )
}
