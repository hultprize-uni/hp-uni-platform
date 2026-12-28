'use server'

import { Prisma } from '@prisma/client'
import { revalidatePath } from 'next/cache'
import { unstable_rethrow } from 'next/navigation'
import type { ActionResult } from '@/lib/actions/types'
import { requireRole } from '@/lib/auth/session'
import { prisma } from '@/lib/prisma'
import { removePublicAsset, uploadCmsImage } from '@/lib/supabase/public-assets'
import { fieldErrors } from '@/lib/validations/cms-schema'
import { winnerSchema } from '@/lib/validations/people-schema'

const fail = (message: string): ActionResult => ({ success: false, message })
const conflict = fail('El ganador cambió en otra sesión. Recarga la página antes de guardar.')

function published(message: string): ActionResult {
  revalidatePath('/')
  revalidatePath('/admin/cms', 'layout')
  return { success: true, message }
}

/** Crea un ganador o, si el formulario incluye `id`, actualiza el existente. */
export async function saveWinnerAction(formData: FormData): Promise<ActionResult> {
  await requireRole('ADMIN')
  const parsed = winnerSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { ...fail('Revisa los campos marcados.'), errors: fieldErrors(parsed.error) }
  const id = formData.get('id')
  const current = typeof id === 'string'
    ? await prisma.pastWinner.findUnique({ where: { id }, select: { id: true, photoUrl: true, updatedAt: true } })
    : null
  if (id !== null && (!current || current.updatedAt.toISOString() !== formData.get('version'))) return conflict

  let uploaded: string | undefined
  try {
    const asset = await uploadCmsImage(formData.get('image'), 'winners')
    if (asset.error) return { success: false, message: asset.error, errors: { image: [asset.error] } }
    uploaded = asset.url
    const data = { ...parsed.data, order: parsed.data.place, photoUrl: uploaded ?? current?.photoUrl ?? null }
    if (current) {
      const result = await prisma.pastWinner.updateMany({ where: { id: current.id, updatedAt: current.updatedAt }, data })
      if (!result.count) {
        if (uploaded) await removePublicAsset(uploaded)
        return conflict
      }
    } else {
      await prisma.pastWinner.create({ data })
    }
  } catch (error) {
    unstable_rethrow(error)
    if (uploaded) await removePublicAsset(uploaded)
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      const message = 'Ese puesto ya está ocupado en esa edición.'
      return { success: false, message, errors: { place: [message] } }
    }
    console.error('[SAVE_WINNER_ERROR]', error)
    return fail('No se pudo guardar el ganador.')
  }
  if (uploaded && current?.photoUrl) await removePublicAsset(current.photoUrl)
  return published(current ? 'Ganador actualizado.' : 'Ganador agregado.')
}

export async function deleteWinnerAction(id: string): Promise<ActionResult> {
  await requireRole('ADMIN')
  try {
    const deleted = await prisma.pastWinner.delete({ where: { id: String(id) }, select: { photoUrl: true } })
    if (deleted.photoUrl) await removePublicAsset(deleted.photoUrl)
  } catch (error) {
    unstable_rethrow(error)
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') return fail('El ganador ya no existe.')
    console.error('[DELETE_WINNER_ERROR]', error)
    return fail('No se pudo eliminar el ganador.')
  }
  return published('Ganador eliminado.')
}
