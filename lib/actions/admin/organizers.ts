'use server'

// Equipo organizador de la landing (RF-17).
import { Prisma } from '@prisma/client'
import { revalidatePath } from 'next/cache'
import { unstable_rethrow } from 'next/navigation'
import type { ActionResult } from '@/lib/actions/types'
import { requireRole } from '@/lib/auth/session'
import { prisma } from '@/lib/prisma'
import { removePublicAsset, uploadCmsImage } from '@/lib/supabase/public-assets'
import { fieldErrors, reorderSchema } from '@/lib/validations/cms-schema'
import { organizerSchema } from '@/lib/validations/people-schema'

const fail = (message: string): ActionResult => ({ success: false, message })
const missing = fail('Esa persona ya no está en la lista. Recarga la página.')
const isMissing = (error: unknown) => error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025'

function published(message: string): ActionResult {
  revalidatePath('/')
  revalidatePath('/sponsors')
  revalidatePath('/admin/cms', 'layout')
  return { success: true, message }
}

/** Agrega una persona o, si se indica `id`, actualiza la existente. */
export async function saveOrganizerAction(id: string | null, formData: FormData): Promise<ActionResult> {
  await requireRole('ADMIN')
  const parsed = organizerSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { ...fail('Revisa los campos marcados.'), errors: fieldErrors(parsed.error) }
  let uploaded: string | undefined
  let replaced: string | null | undefined
  try {
    const current = id === null ? null : await prisma.organizerProfile.findUnique({ where: { id: String(id) }, select: { id: true, photoUrl: true } })
    if (id !== null && !current) return missing
    const asset = await uploadCmsImage(formData.get('photo'), 'team')
    if (asset.error) return { success: false, message: asset.error, errors: { photo: [asset.error] } }
    uploaded = asset.url
    if (current) {
      await prisma.organizerProfile.update({ where: { id: current.id }, data: { ...parsed.data, ...(uploaded && { photoUrl: uploaded }) } })
      replaced = uploaded && current.photoUrl
    } else {
      const last = await prisma.organizerProfile.aggregate({ _max: { order: true } })
      await prisma.organizerProfile.create({ data: { ...parsed.data, photoUrl: uploaded, order: (last._max.order ?? -1) + 1 } })
    }
  } catch (error) {
    unstable_rethrow(error)
    if (uploaded) await removePublicAsset(uploaded)
    if (isMissing(error)) return missing
    console.error('[SAVE_ORGANIZER_ERROR]', error)
    return fail('No se pudo guardar el perfil.')
  }
  if (replaced) await removePublicAsset(replaced)
  return published(id === null ? 'Persona agregada.' : 'Perfil actualizado.')
}

export async function deleteOrganizerAction(id: string): Promise<ActionResult> {
  await requireRole('ADMIN')
  try {
    const deleted = await prisma.organizerProfile.delete({ where: { id: String(id) }, select: { photoUrl: true } })
    if (deleted.photoUrl) await removePublicAsset(deleted.photoUrl)
  } catch (error) {
    unstable_rethrow(error)
    if (isMissing(error)) return missing
    console.error('[DELETE_ORGANIZER_ERROR]', error)
    return fail('No se pudo eliminar el perfil.')
  }
  return published('Persona eliminada del equipo.')
}

export async function reorderOrganizersAction(orderedIds: string[]): Promise<ActionResult> {
  await requireRole('ADMIN')
  const parsed = reorderSchema.safeParse(orderedIds)
  if (!parsed.success) return fail('No se pudo ordenar el equipo.')
  try {
    const current = new Set((await prisma.organizerProfile.findMany({ select: { id: true } })).map(({ id }) => id))
    if (current.size !== parsed.data.length || !parsed.data.every((id) => current.has(id)))
      return fail('El equipo cambió. Recarga la página antes de continuar.')
    await prisma.$transaction(parsed.data.map((id, order) => prisma.organizerProfile.update({ where: { id }, data: { order } })))
  } catch (error) {
    unstable_rethrow(error)
    if (isMissing(error)) return missing
    console.error('[REORDER_ORGANIZERS_ERROR]', error)
    return fail('No se pudo ordenar el equipo.')
  }
  return published('Orden actualizado.')
}
