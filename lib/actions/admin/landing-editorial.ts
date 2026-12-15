'use server'

import { Prisma } from '@prisma/client'
import { revalidatePath } from 'next/cache'
import { redirect, unstable_rethrow } from 'next/navigation'
import { requireRole } from '@/lib/auth/session'
import { EDITORIAL_CARDS, EDITORIAL_FIELDS, editorialPhotoCardSchema, editorialTextCardSchema, landingEditorialSchema } from '@/lib/cms/landing-editorial'
import { LANDING_EDITORIAL_KEY } from '@/lib/cms/keys'
import { prisma } from '@/lib/prisma'
import { getLandingEditorial } from '@/lib/queries/public'
import { removePublicAsset, uploadCmsImage } from '@/lib/supabase/public-assets'

const conflict = 'Otra persona actualizó la landing. Recarga la página antes de guardar.'
const invalid = 'Revisa los campos antes de guardar.'

export async function updateLandingEditorial(form: FormData): Promise<string> {
  await requireRole('ADMIN')
  const group = form.get('group')
  const version = form.get('version')
  if (typeof group !== 'string' || typeof version !== 'string') return invalid
  const current = await getLandingEditorial()
  if (version !== current.version) return conflict

  let next: unknown
  let uploaded: string | undefined
  let replaced: string | undefined
  try {
    if (Object.hasOwn(EDITORIAL_FIELDS, group)) {
      const fields = EDITORIAL_FIELDS[group as keyof typeof EDITORIAL_FIELDS]
      next = Object.fromEntries(Object.keys(fields).map(name => [name, form.get(name)]))
    } else if (Object.hasOwn(EDITORIAL_CARDS, group)) {
      const key = group as keyof typeof EDITORIAL_CARDS
      const rawIndex = form.get('index')
      if (typeof rawIndex !== 'string' || !/^\d+$/.test(rawIndex)) return invalid
      const index = Number(rawIndex)
      const items = current.content[key]
      const item = items[index]
      if (!item) return invalid
      const text = { title: form.get('title'), description: form.get('description') }

      if ('src' in item && typeof item.src === 'string') {
        const photo = editorialPhotoCardSchema.safeParse({ ...text, src: item.src, alt: form.get('alt') })
        if (!photo.success) return invalid
        const asset = await uploadCmsImage(form.get('image'), 'home')
        if (asset.error) return asset.error
        uploaded = asset.url
        replaced = item.src
        next = items.map((entry, position) => position === index
          ? { ...photo.data, src: uploaded ?? photo.data.src }
          : entry)
      } else {
        const card = editorialTextCardSchema.safeParse(text)
        if (!card.success) return invalid
        next = items.map((entry, position) => position === index ? card.data : entry)
      }
    } else {
      return invalid
    }

    const value = landingEditorialSchema.safeParse({ ...current.content, [group]: next })
    if (!value.success) {
      if (uploaded) await removePublicAsset(uploaded)
      return invalid
    }
    if (version) {
      const result = await prisma.siteContent.updateMany({
        where: { key: LANDING_EDITORIAL_KEY, updatedAt: new Date(version) },
        data: { value: value.data },
      })
      if (!result.count) {
        if (uploaded) await removePublicAsset(uploaded)
        return conflict
      }
    } else {
      await prisma.siteContent.create({ data: { key: LANDING_EDITORIAL_KEY, value: value.data } })
    }
  } catch (error) {
    unstable_rethrow(error)
    if (uploaded) await removePublicAsset(uploaded)
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return conflict
    console.error('[UPDATE_LANDING_EDITORIAL]', error)
    return 'No se pudo guardar el contenido.'
  }

  if (uploaded && replaced) await removePublicAsset(replaced)
  revalidatePath('/')
  revalidatePath('/admin/inicio')
  redirect('/admin/inicio?editorial=' + group + '#editorial-' + group)
}
