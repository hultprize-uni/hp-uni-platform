import { CmsImageField } from '@/components/admin/cms-image-field'
import { CmsMediaForm } from '@/components/admin/cms-media-form'
import { updateWinnerAction } from '@/lib/actions/admin/winners'
import { requireRole } from '@/lib/auth/session'
import { prisma } from '@/lib/prisma'
import { WINNERS_EDITION } from '@/lib/site-config'

export default async function AdminWinners({ searchParams }: { searchParams: Promise<{ guardado?: string }> }) {
  await requireRole('ADMIN')
  const [winners, params] = await Promise.all([
    prisma.pastWinner.findMany({ where: { edition: WINNERS_EDITION }, orderBy: { place: 'asc' } }),
    searchParams,
  ])
  const inputClass = 'w-full border border-white/25 bg-brand-ink px-3 py-2 text-white'

  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-12 sm:px-8">
      <h1 className="text-3xl font-semibold text-white">Ganadores de {WINNERS_EDITION}</h1>
      {params.guardado === '1' && <p className="mt-4 text-sm text-brand-cyan" role="status">Ganador actualizado.</p>}
      {!winners.length && <p className="mt-4 text-sm text-white/75">Aún no hay ganadores registrados para esta edición.</p>}
      <div className="mt-7 grid gap-5 md:grid-cols-3">
        {winners.map(winner => (
          <CmsMediaForm key={`${winner.id}:${winner.updatedAt.toISOString()}`} action={updateWinnerAction} label={`Puesto ${winner.place}`}>
            <input type="hidden" name="id" value={winner.id} />
            <input type="hidden" name="version" value={winner.updatedAt.toISOString()} />
            <label className="grid gap-2 text-sm">Nombre del equipo
              <input className={inputClass} name="teamName" defaultValue={winner.teamName} maxLength={120} required />
            </label>
            <label className="grid gap-2 text-sm">Descripción
              <textarea className={inputClass} name="description" defaultValue={winner.description} rows={4} maxLength={600} required />
            </label>
            <label className="grid gap-2 text-sm">LinkedIn (opcional)
              <input className={inputClass} name="linkedinUrl" type="url" defaultValue={winner.linkedinUrl ?? ''} maxLength={500} />
            </label>
            <CmsImageField name="image" label="Reemplazar foto" current={winner.photoUrl} />
          </CmsMediaForm>
        ))}
      </div>
    </main>
  )
}
