'use server'

import { revalidatePath } from 'next/cache'
import { unstable_rethrow } from 'next/navigation'
import { Prisma } from '@prisma/client'
import type { ActionResult } from '@/lib/actions/types'
import { requireRole } from '@/lib/auth/session'
import { bootcampDetailsSchema, type BootcampDetails } from '@/lib/cms/bootcamp'
import { BOOTCAMP_CONTENT_KEY } from '@/lib/cms/keys'
import { prisma } from '@/lib/prisma'
import { getBootcampDetails } from '@/lib/queries/public'
import { removePublicAsset, uploadCmsImage } from '@/lib/supabase/public-assets'

function speakerPhotos({ sessions }: BootcampDetails) {
  return new Set(sessions.map(session => session.speakerPhoto).filter(Boolean))
}

const fail = (message: string): ActionResult => ({ success: false, message })

export async function updateBootcampAction(formData: FormData): Promise<ActionResult> {
  await requireRole('ADMIN')

  const version = formData.get('version')
  let sessions: unknown
  const raw = formData.get('sessions')
  try {
    if (typeof raw === 'string' && raw.length <= 120000) sessions = JSON.parse(raw)
  } catch {
    return fail('No se pudo leer la lista de sesiones.')
  }
  const parsed = bootcampDetailsSchema.safeParse({ lumaUrl: formData.get('lumaUrl'), sessions })
  if (!parsed.success || typeof version !== 'string' || (version && Number.isNaN(Date.parse(version)))) {
    return fail('Revisa las fechas, los horarios y el enlace de Luma. La hora de fin debe ser posterior a la de inicio.')
  }

  const conflict = fail('Otra persona actualizó el Bootcamp. Recarga la página antes de guardar.')
  const current = await getBootcampDetails()
  if (version !== current.version) return conflict

  const details = parsed.data
  const uploaded: string[] = []
  const discardUploads = () => Promise.all(uploaded.map(removePublicAsset))
  try {
    for (const session of details.sessions) {
      const asset = await uploadCmsImage(formData.get('photo-' + session.id), 'speakers')
      if (asset.error) {
        await discardUploads()
        return fail(`${session.title}: ${asset.error}`)
      }
      if (asset.url) {
        uploaded.push(asset.url)
        session.speakerPhoto = asset.url
      }
    }

    if (version) {
      const update = await prisma.siteContent.updateMany({
        where: { key: BOOTCAMP_CONTENT_KEY, updatedAt: new Date(version) },
        data: { value: details },
      })
      if (!update.count) {
        await discardUploads()
        return conflict
      }
    } else {
      await prisma.siteContent.create({ data: { key: BOOTCAMP_CONTENT_KEY, value: details } })
    }
  } catch (error) {
    unstable_rethrow(error)
    await discardUploads()
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return conflict
    console.error('[UPDATE_BOOTCAMP_ERROR]', error)
    return fail('No se pudo guardar el Bootcamp. Inténtalo de nuevo.')
  }

  // Las fotos que ya no usa ninguna sesión se borran del almacenamiento después de guardar.
  const inUse = speakerPhotos(details)
  await Promise.all([...speakerPhotos(current.details)].filter(photo => !inUse.has(photo)).map(removePublicAsset))

  revalidatePath('/bootcamp')
  revalidatePath('/sponsors')
  revalidatePath('/cronograma')
  revalidatePath('/')
  revalidatePath('/admin/cms', 'layout')
  return { success: true, message: 'Bootcamp actualizado.' }
}
