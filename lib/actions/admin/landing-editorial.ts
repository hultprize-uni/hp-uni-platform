'use server'

import { Prisma } from '@prisma/client'
import { revalidatePath } from 'next/cache'
import { unstable_rethrow } from 'next/navigation'
import type { z } from 'zod'
import type { ActionResult } from '@/lib/actions/types'
import { requireRole } from '@/lib/auth/session'
import { arrange, arrangeSchema, type ArrangeChange } from '@/lib/cms/arrange'
import { EDITORIAL_CARDS, EDITORIAL_FIELDS, editorialPhotoCardSchema, editorialTextCardSchema, landingEditorialSchema, type LandingEditorial } from '@/lib/cms/landing-editorial'
import { LANDING_EDITORIAL_KEY } from '@/lib/cms/keys'
import { prisma } from '@/lib/prisma'
import { getLandingEditorial } from '@/lib/queries/public'
import { removePublicAsset, uploadCmsImage } from '@/lib/supabase/public-assets'

type TextGroup = keyof typeof EDITORIAL_FIELDS
type CardGroup = keyof typeof EDITORIAL_CARDS

const fail = (message: string): ActionResult => ({ success: false, message })
const conflict = fail('Otra persona actualizó la landing. Recarga la página antes de guardar.')
const invalid = fail('Revisa los campos antes de guardar.')

/** Rechazo de validación con el mensaje de cada campo, identificado por el último tramo de su ruta. */
function rejected(error: z.ZodError): ActionResult {
  const errors: Record<string, string[]> = {}
  for (const issue of error.issues) (errors[String(issue.path.at(-1))] ??= []).push(issue.message)
  return { ...invalid, errors }
}

/** Escribe el contenido solo si nadie lo cambió desde `version`. */
async function persist(value: LandingEditorial, version: string): Promise<boolean> {
  if (!version) {
    try {
      await prisma.siteContent.create({ data: { key: LANDING_EDITORIAL_KEY, value } })
      return true
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return false
      throw error
    }
  }
  const { count } = await prisma.siteContent.updateMany({
    where: { key: LANDING_EDITORIAL_KEY, updatedAt: new Date(version) },
    data: { value },
  })
  return count > 0
}

function published(message: string): ActionResult {
  // Los textos generales (contacto y pie) aparecen en todas las páginas públicas.
  revalidatePath('/', 'layout')
  return { success: true, message }
}

/** Guarda un grupo de textos (solo los campos enviados) o una pieza de una lista; un índice igual al total la agrega. */
export async function updateLandingEditorial(form: FormData): Promise<ActionResult> {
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
      const fields = EDITORIAL_FIELDS[group as TextGroup]
      const sent = Object.keys(fields).filter(name => form.has(name))
      if (!sent.length) return invalid
      next = {
        ...current.content[group as TextGroup],
        ...Object.fromEntries(sent.map(name => [name, form.get(name)])),
      }
    } else if (Object.hasOwn(EDITORIAL_CARDS, group)) {
      const { photo, max } = EDITORIAL_CARDS[group as CardGroup]
      const rawIndex = form.get('index')
      if (typeof rawIndex !== 'string' || !/^\d+$/.test(rawIndex)) return invalid
      const index = Number(rawIndex)
      const items: { title: string; description: string; src?: string }[] = current.content[group as CardGroup]
      if (index > items.length) return invalid
      if (index === items.length && items.length >= max) return fail(`Esta lista admite hasta ${max} elementos.`)
      const text = { title: form.get('title'), description: form.get('description') }

      let entry
      if (photo) {
        const currentSrc = items[index]?.src
        const details = editorialPhotoCardSchema.omit({ src: true }).safeParse({ ...text, alt: form.get('alt') })
        if (!details.success) return rejected(details.error)
        const asset = await uploadCmsImage(form.get('image'), 'home')
        const imageError = asset.error ?? (asset.url || currentSrc ? undefined : 'Elige una foto.')
        if (imageError) return { success: false, message: imageError, errors: { image: [imageError] } }
        uploaded = asset.url
        replaced = currentSrc
        entry = { ...details.data, src: uploaded ?? currentSrc }
      } else {
        const card = editorialTextCardSchema.safeParse(text)
        if (!card.success) return rejected(card.error)
        entry = card.data
      }
      next = [...items.slice(0, index), entry, ...items.slice(index + 1)]
    } else {
      return invalid
    }

    const value = landingEditorialSchema.safeParse({ ...current.content, [group]: next })
    if (!value.success || !(await persist(value.data, version))) {
      if (uploaded) await removePublicAsset(uploaded)
      return value.success ? conflict : rejected(value.error)
    }
  } catch (error) {
    unstable_rethrow(error)
    if (uploaded) await removePublicAsset(uploaded)
    console.error('[UPDATE_LANDING_EDITORIAL]', error)
    return fail('No se pudo guardar el contenido.')
  }

  if (uploaded && replaced) await removePublicAsset(replaced)
  return published('Cambios publicados.')
}

/** Ordena o elimina una pieza de una lista de la landing. */
export async function arrangeLandingCards(group: CardGroup, version: string, change: ArrangeChange): Promise<ActionResult> {
  await requireRole('ADMIN')
  const parsed = arrangeSchema.safeParse(change)
  if (!parsed.success || typeof group !== 'string' || !Object.hasOwn(EDITORIAL_CARDS, group)) return invalid
  try {
    const current = await getLandingEditorial()
    if (version !== current.version) return conflict
    const items: { title: string; src?: string }[] = current.content[group]
    const next = arrange(items, parsed.data, EDITORIAL_CARDS[group].min)
    if (!next) return fail('No se puede aplicar ese cambio.')
    const value = landingEditorialSchema.parse({ ...current.content, [group]: next })
    if (!(await persist(value, version))) return conflict
    const removed = parsed.data.type === 'delete' ? items[parsed.data.index].src : undefined
    if (removed) await removePublicAsset(removed)
  } catch (error) {
    unstable_rethrow(error)
    console.error('[ARRANGE_LANDING_EDITORIAL]', error)
    return fail('No se pudo guardar el cambio.')
  }
  return published(parsed.data.type === 'delete' ? 'Elemento eliminado.' : 'Orden actualizado.')
}
