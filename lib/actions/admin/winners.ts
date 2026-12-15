'use server'

import { revalidatePath } from 'next/cache'
import { redirect, unstable_rethrow } from 'next/navigation'
import { z } from 'zod'
import { requireRole } from '@/lib/auth/session'
import { prisma } from '@/lib/prisma'
import { removePublicAsset, uploadCmsImage } from '@/lib/supabase/public-assets'

const winnerFields = z.object({
  id: z.string().trim().min(1).max(100),
  version: z.iso.datetime(),
  teamName: z.string().trim().min(1).max(120),
  description: z.string().trim().min(1).max(600),
  linkedinUrl: z.string().trim().max(500).refine(value => {
    if (!value) return true
    const url = URL.parse(value)
    return url?.protocol === 'https:' && (url.hostname === 'linkedin.com' || url.hostname.endsWith('.linkedin.com'))
      && !url.username && !url.password && !url.port && url.pathname !== '/'
  }),
})

export async function updateWinnerAction(formData: FormData): Promise<string> {
  await requireRole('ADMIN')
  const parsed = winnerFields.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return 'Revisa el nombre, la descripción y el enlace de LinkedIn.'
  const { id, version, teamName, description, linkedinUrl } = parsed.data
  const current = await prisma.pastWinner.findUnique({ where: { id }, select: { photoUrl: true, updatedAt: true } })
  const conflict = 'El ganador cambió en otra sesión. Recarga la página antes de guardar.'
  if (!current || current.updatedAt.toISOString() !== version) return conflict

  let uploaded: string | undefined
  try {
    const asset = await uploadCmsImage(formData.get('image'), 'winners')
    if (asset.error) return asset.error
    uploaded = asset.url
    const result = await prisma.pastWinner.updateMany({
      where: { id, updatedAt: current.updatedAt },
      data: { teamName, description, linkedinUrl: linkedinUrl || null, photoUrl: uploaded ?? current.photoUrl },
    })
    if (!result.count) {
      if (uploaded) await removePublicAsset(uploaded)
      return conflict
    }
  } catch (error) {
    unstable_rethrow(error)
    if (uploaded) await removePublicAsset(uploaded)
    console.error('[UPDATE_WINNER_ERROR]', error)
    return 'No se pudo guardar el ganador.'
  }
  if (uploaded && current.photoUrl) await removePublicAsset(current.photoUrl)
  revalidatePath('/')
  revalidatePath('/admin/ganadores')
  redirect('/admin/ganadores?guardado=1')
}
