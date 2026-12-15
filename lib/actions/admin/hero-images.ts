'use server'

import { Prisma } from '@prisma/client'
import { revalidatePath } from 'next/cache'
import { redirect, unstable_rethrow } from 'next/navigation'
import { z } from 'zod'
import { requireRole } from '@/lib/auth/session'
import { defaultHeroImages, heroImageSchema } from '@/lib/cms/hero-images'
import { HERO_IMAGES_KEY } from '@/lib/cms/keys'
import { prisma } from '@/lib/prisma'
import { getHeroImages } from '@/lib/queries/public'
import { removePublicAsset, uploadCmsImage } from '@/lib/supabase/public-assets'

const indexSchema = z.coerce.number().int().min(0).max(defaultHeroImages.length - 1)

export async function updateHeroImageAction(formData: FormData): Promise<string> {
  await requireRole('ADMIN')
  const rawIndex = formData.get('index')
  const index = indexSchema.safeParse(rawIndex)
  const version = formData.get('version')
  if (typeof rawIndex !== 'string' || !rawIndex.trim() || !index.success || typeof version !== 'string') {
    return 'La imagen seleccionada es inválida.'
  }

  const { images, version: currentVersion } = await getHeroImages()
  const conflict = 'Otra persona actualizó el inicio. Recarga la página y vuelve a intentarlo.'
  if (version !== currentVersion) return conflict
  const current = images[index.data]
  const image = heroImageSchema.safeParse({ src: current.src, alt: formData.get('alt'), caption: formData.get('caption') })
  if (!image.success) return 'Revisa el texto alternativo y el pie de foto.'

  let uploaded: string | undefined
  try {
    const asset = await uploadCmsImage(formData.get('image'), 'home')
    if (asset.error) return asset.error
    uploaded = asset.url
    const next = images.map((entry, position) => position === index.data
      ? { ...image.data, src: uploaded ?? current.src }
      : entry)
    if (version) {
      const result = await prisma.siteContent.updateMany({
        where: { key: HERO_IMAGES_KEY, updatedAt: new Date(version) },
        data: { value: next },
      })
      if (!result.count) {
        if (uploaded) await removePublicAsset(uploaded)
        return conflict
      }
    } else {
      await prisma.siteContent.create({ data: { key: HERO_IMAGES_KEY, value: next } })
    }
  } catch (error) {
    unstable_rethrow(error)
    if (uploaded) await removePublicAsset(uploaded)
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return conflict
    console.error('[UPDATE_HERO_IMAGE_ERROR]', error)
    return 'No se pudo guardar la imagen.'
  }

  if (uploaded) await removePublicAsset(current.src)
  revalidatePath('/')
  revalidatePath('/admin/inicio')
  redirect('/admin/inicio?guardado=1')
}
