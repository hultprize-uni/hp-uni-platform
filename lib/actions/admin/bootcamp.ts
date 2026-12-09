'use server'

import { revalidatePath } from 'next/cache'
import { redirect, unstable_rethrow } from 'next/navigation'
import { Prisma } from '@prisma/client'
import { BOOTCAMP_SESSIONS } from '@/lib/competition-program'
import { requireRole } from '@/lib/auth/session'
import { bootcampDetailsSchema } from '@/lib/cms/bootcamp'
import { BOOTCAMP_CONTENT_KEY } from '@/lib/cms/keys'
import { prisma } from '@/lib/prisma'

export async function updateBootcampAction(_: string, formData: FormData): Promise<string> {
  await requireRole('ADMIN')

  const version = formData.get('version')
  const parsed = bootcampDetailsSchema.safeParse({
    lumaUrl: formData.get('lumaUrl'),
    speakers: BOOTCAMP_SESSIONS.map((_, index) => formData.get(`speaker-${index}`)),
    dates: BOOTCAMP_SESSIONS.map((_, index) => formData.get(`date-${index}`)),
    topics: BOOTCAMP_SESSIONS.map((_, index) => formData.get(`topic-${index}`)),
  })
  if (!parsed.success || typeof version !== 'string' || (version && Number.isNaN(Date.parse(version)))) {
    return 'Revisa las fechas, los temas, el enlace de Luma y los nombres de los ponentes.'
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
