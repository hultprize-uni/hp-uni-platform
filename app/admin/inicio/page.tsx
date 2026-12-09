import { CmsImageField } from '@/components/admin/cms-image-field'
import { CmsMediaForm } from '@/components/admin/cms-media-form'
import { updateHeroImageAction } from '@/lib/actions/admin/hero-images'
import { requireRole } from '@/lib/auth/session'
import { getHeroImages } from '@/lib/queries/public'

export default async function AdminHomePhotos({ searchParams }: { searchParams: Promise<{ guardado?: string }> }) {
  await requireRole('ADMIN')
  const [{ images, version }, params] = await Promise.all([getHeroImages(), searchParams])
  const inputClass = 'w-full border border-white/25 bg-brand-ink px-3 py-2 text-white'

  return (
    <main className="mx-auto w-full max-w-5xl px-5 py-12 sm:px-8">
      <h1 className="text-3xl font-semibold text-white">Fotos del inicio</h1>
      <p className="mt-3 text-sm text-white/75">Reemplaza las fotos del carrusel o el fondo del inicio.</p>
      {params.guardado === '1' && <p className="mt-4 text-sm text-brand-cyan" role="status">Imagen guardada.</p>}
      <div className="mt-7 grid gap-5 sm:grid-cols-2">
        {images.map((image, index) => {
          const background = index === images.length - 1
          return (
            <CmsMediaForm key={`${index}:${version}`} action={updateHeroImageAction} label={background ? 'Fondo del inicio' : `Foto ${index + 1} del carrusel`}>
              <input type="hidden" name="index" value={index} />
              <input type="hidden" name="version" value={version} />
              <CmsImageField name="image" label="Reemplazar foto" current={image.src} required={background} />
              {background ? (
                <>
                  <input type="hidden" name="alt" value="" />
                  <input type="hidden" name="caption" value="" />
                </>
              ) : (
                <>
                  <label className="grid gap-2 text-sm">Texto alternativo
                    <input className={inputClass} name="alt" defaultValue={image.alt} maxLength={180} />
                  </label>
                  <label className="grid gap-2 text-sm">Pie de foto
                    <input className={inputClass} name="caption" defaultValue={image.caption} maxLength={120} />
                  </label>
                </>
              )}
            </CmsMediaForm>
          )
        })}
      </div>
    </main>
  )
}
