'use server'

import { revalidatePath } from 'next/cache'
import { redirect, unstable_rethrow } from 'next/navigation'
import { Prisma } from '@prisma/client'
import { requireRole } from '@/lib/auth/session'
import { bootcampDetailsSchema } from '@/lib/cms/bootcamp'
import { BOOTCAMP_CONTENT_KEY } from '@/lib/cms/keys'
import { prisma } from '@/lib/prisma'

export async function updateBootcampAction(_: string, formData: FormData): Promise<string> {
  await requireRole('ADMIN')

  const version = formData.get('version')
  let sessions: unknown
  const raw = formData.get('sessions')
  try {
    if (typeof raw === 'string' && raw.length <= 60000) sessions = JSON.parse(raw)
  } catch {
    return 'No se pudo leer la lista de sesiones.'
  }
  const parsed = bootcampDetailsSchema.safeParse({ lumaUrl: formData.get('lumaUrl'), sessions })
  if (!parsed.success || typeof version !== 'string' || (version && Number.isNaN(Date.parse(version)))) {
    return 'Revisa las fechas, los campos de las sesiones y el enlace de Luma.'
  }

  const conflict = 'Otra persona actualizó el Bootcamp. Recarga la página antes de guardar.'
  try {
    if (version) {
      const update = await prisma.siteContent.updateMany({
        where: { key: BOOTCAMP_CONTENT_KEY, updatedAt: new Date(version) },
        data: { value: parsed.data },
      })
      if (!update.count) return conflict
    } else {
      await prisma.siteContent.create({ data: { key: BOOTCAMP_CONTENT_KEY, value: parsed.data } })
    }
  } catch (error) {
    unstable_rethrow(error)
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return conflict
    console.error('[UPDATE_BOOTCAMP_ERROR]', error)
    return 'No se pudo guardar el Bootcamp. Inténtalo de nuevo.'
  }

  revalidatePath('/bootcamp')
  revalidatePath('/cronograma')
  revalidatePath('/')
  revalidatePath('/admin/bootcamp')
  redirect('/admin/bootcamp?guardado=1')
}
