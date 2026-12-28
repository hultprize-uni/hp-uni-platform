'use server'

import { Prisma } from '@prisma/client'
import { revalidatePath } from 'next/cache'
import { unstable_rethrow } from 'next/navigation'
import type { ActionResult } from '@/lib/actions/types'
import { requireRole } from '@/lib/auth/session'
import { arrange, arrangeSchema, type ArrangeChange } from '@/lib/cms/arrange'
import { heroImageSchema, MAX_HERO_SLIDES, type HeroImage } from '@/lib/cms/hero-images'
import { HERO_IMAGES_KEY } from '@/lib/cms/keys'
import { prisma } from '@/lib/prisma'
import { getHeroImages } from '@/lib/queries/public'
import { removePublicAsset, uploadCmsImage } from '@/lib/supabase/public-assets'

const fail = (message: string): ActionResult => ({ success: false, message })
const conflict = fail('Otra persona actualizó el inicio. Recarga la página y vuelve a intentarlo.')

/** Escribe las fotos solo si nadie las cambió desde `version`. */
async function persist(value: HeroImage[], version: string): Promise<boolean> {
  if (!version) {
    try {
      await prisma.siteContent.create({ data: { key: HERO_IMAGES_KEY, value } })
      return true
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return false
      throw error
    }
  }
  const { count } = await prisma.siteContent.updateMany({
    where: { key: HERO_IMAGES_KEY, updatedAt: new Date(version) },
    data: { value },
  })
  return count > 0
}

function published(message: string): ActionResult {
  revalidatePath('/')
  revalidatePath('/admin/cms', 'layout')
  return { success: true, message }
}

/** Cambia una foto del carrusel o el fondo (última posición). El índice "new" agrega una al final del carrusel. */
export async function updateHeroImageAction(formData: FormData): Promise<ActionResult> {
  await requireRole('ADMIN')
  const rawIndex = formData.get('index')
  const version = formData.get('version')
  const { images, version: currentVersion } = await getHeroImages()
  const adding = rawIndex === 'new'
  const index = adding ? images.length - 1 : Number(rawIndex)
  if (typeof rawIndex !== 'string' || !(adding || /^\d+$/.test(rawIndex)) || index >= images.length || typeof version !== 'string')
    return fail('La imagen seleccionada es inválida.')
  if (version !== currentVersion) return conflict
  if (adding && images.length > MAX_HERO_SLIDES) return fail(`El carrusel admite hasta ${MAX_HERO_SLIDES} fotos.`)
  const current = adding ? null : images[index]
  const details = heroImageSchema.omit({ src: true }).safeParse({ alt: formData.get('alt'), caption: formData.get('caption') })
  if (!details.success) return fail('Revisa la descripción y el pie de foto.')

  let uploaded: string | undefined
  try {
    const asset = await uploadCmsImage(formData.get('image'), 'home')
    uploaded = asset.url
    const src = uploaded ?? current?.src
    if (asset.error || !src) {
      const message = asset.error ?? 'Elige una foto.'
      return { success: false, message, errors: { image: [message] } }
    }
    const next = [...images.slice(0, index), { ...details.data, src }, ...images.slice(adding ? index : index + 1)]
    if (!(await persist(next, version))) {
      if (uploaded) await removePublicAsset(uploaded)
      return conflict
    }
  } catch (error) {
    unstable_rethrow(error)
    if (uploaded) await removePublicAsset(uploaded)
    console.error('[UPDATE_HERO_IMAGE_ERROR]', error)
    return fail('No se pudo guardar la imagen.')
  }

  if (uploaded && current) await removePublicAsset(current.src)
  return published(adding ? 'Foto agregada.' : 'Foto publicada.')
}

/** Ordena o elimina una foto del carrusel; el fondo no se mueve. */
export async function arrangeHeroImages(version: string, change: ArrangeChange): Promise<ActionResult> {
  await requireRole('ADMIN')
  const parsed = arrangeSchema.safeParse(change)
  if (!parsed.success) return fail('No se puede aplicar ese cambio.')
  try {
    const { images, version: currentVersion } = await getHeroImages()
    if (version !== currentVersion) return conflict
    const slides = images.slice(0, -1)
    const next = arrange(slides, parsed.data, 1)
    if (!next) return fail('No se puede aplicar ese cambio.')
    if (!(await persist([...next, images[images.length - 1]], version))) return conflict
    if (parsed.data.type === 'delete') await removePublicAsset(slides[parsed.data.index].src)
  } catch (error) {
    unstable_rethrow(error)
    console.error('[ARRANGE_HERO_IMAGES_ERROR]', error)
    return fail('No se pudo guardar el cambio.')
  }
  return published(parsed.data.type === 'delete' ? 'Foto eliminada.' : 'Orden actualizado.')
}
