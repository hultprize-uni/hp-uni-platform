import { CmsImageField } from '@/components/admin/cms-image-field'
import { CmsMediaForm } from '@/components/admin/cms-media-form'
import { updateLandingEditorial } from '@/lib/actions/admin/landing-editorial'
import { EDITORIAL_CARDS, EDITORIAL_FIELDS, type LandingEditorial } from '@/lib/cms/landing-editorial'

const input = 'w-full border border-white/25 bg-brand-ink px-3 py-2 text-white'
const textGroups = [
  ['home', 'Títulos y textos de las secciones'],
  ['global', 'Presentación y misión global'],
  ['campus', 'Nosotros, misión y visión UNI'],
] as const

export function LandingEditorialEditor({ content, version, saved }: {
  content: LandingEditorial
  version: string
  saved?: string
}) {
  return (
    <section id="contenido-editorial" className="mt-12 scroll-mt-6 space-y-6 border-t border-white/15 pt-8">
      <h2 className="text-2xl font-semibold tracking-tight text-white">Contenido y fotos de la landing</h2>
      {textGroups.map(([group, label]) => (
        <section key={group} id={'editorial-' + group} className="scroll-mt-6">
          {saved === group && <p role="status" className="mb-3 text-sm text-brand-cyan">Contenido guardado.</p>}
          <CmsMediaForm key={version} action={updateLandingEditorial} label={label}>
            <input type="hidden" name="group" value={group} />
            <input type="hidden" name="version" value={version} />
            <div className="grid gap-4 sm:grid-cols-2">
              {Object.entries(EDITORIAL_FIELDS[group]).map(([key, field]) => {
                const value = (content[group] as Record<string, string>)[key]
                return (
                  <label key={key} className="grid gap-2 text-sm">
                    {field.label}
                    {field.max > 120
                      ? <textarea className={input} name={key} defaultValue={value} required maxLength={field.max} rows={3} />
                      : <input className={input} name={key} defaultValue={value} required maxLength={field.max} />}
                  </label>
                )
              })}
            </div>
          </CmsMediaForm>
        </section>
      ))}
      {(Object.keys(EDITORIAL_CARDS) as (keyof typeof EDITORIAL_CARDS)[]).map(group => (
        <section key={group} id={'editorial-' + group} className="scroll-mt-6 border-t border-white/15 pt-6">
          <h3 className="text-lg font-semibold text-white">{EDITORIAL_CARDS[group].label}</h3>
          {saved === group && <p role="status" className="mt-2 text-sm text-brand-cyan">Contenido guardado.</p>}
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {content[group].map((card, index) => (
              <CmsMediaForm key={index + ':' + version} action={updateLandingEditorial} label={card.title}>
                <input type="hidden" name="group" value={group} />
                <input type="hidden" name="index" value={index} />
                <input type="hidden" name="version" value={version} />
                <label className="grid gap-2 text-sm">Título
                  <input className={input} name="title" defaultValue={card.title} required maxLength={120} />
                </label>
                <label className="grid gap-2 text-sm">Descripción
                  <textarea className={input} name="description" defaultValue={card.description} rows={3} maxLength={1000} />
                </label>
                {'src' in card && typeof card.src === 'string' && 'alt' in card && typeof card.alt === 'string' && (
                  <>
                    <label className="grid gap-2 text-sm">Texto alternativo
                      <input className={input} name="alt" defaultValue={card.alt} maxLength={180} required />
                    </label>
                    <CmsImageField name="image" label="Reemplazar foto" current={card.src} />
                  </>
                )}
              </CmsMediaForm>
            ))}
          </div>
        </section>
      ))}
    </section>
  )
}
