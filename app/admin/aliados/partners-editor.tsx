'use client'

import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { CmsImageField } from '@/components/admin/cms-image-field'
import { createPartnerAction, deletePartnerAction, reorderPartnersAction, updatePartnerAction } from '@/lib/actions/admin/cms'
import type { ActionResult } from '@/lib/actions/types'
import { SPONSOR_LEVELS } from '@/lib/sponsorship'
import { publicImageSource } from '@/lib/cms/image-source'
import type { PartnerView } from '@/lib/queries/public'

export function PartnersEditor({ partners }: { partners: PartnerView[] }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [editor, setEditor] = useState<{ id?: string } | null>(null)
  const [feedback, setFeedback] = useState<{ success: boolean; messages: string[] } | null>(null)
  const nameField = useRef<HTMLInputElement>(null)
  const partnerToEdit = partners.find(({ id }) => id === editor?.id)

  useEffect(() => {
    if (editor) nameField.current?.focus()
  }, [editor])

  function applyChange(action: () => Promise<ActionResult<unknown>>, closeEditor = false) {
    setFeedback(null)
    startTransition(async () => {
      try {
        const result = await action()
        const errors = !result.success && result.errors ? Object.values(result.errors).flat() : []
        setFeedback({ success: result.success, messages: errors.length ? errors : [result.message] })
        if (result.success) {
          if (closeEditor) setEditor(null)
          router.refresh()
        }
      } catch {
        setFeedback({ success: false, messages: ['No pudimos confirmar el cambio. Recarga la lista antes de volver a intentarlo.'] })
      }
    })
  }

  function showEditor(id?: string) {
    setFeedback(null)
    setEditor({ id })
  }

  function savePartner(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    applyChange(() => partnerToEdit ? updatePartnerAction(partnerToEdit.id, data) : createPartnerAction(data), true)
  }

  function movePartner(from: number, to: number) {
    const order = partners.map(({ id }) => id)
    const [id] = order.splice(from, 1)
    order.splice(to, 0, id)
    applyChange(() => reorderPartnersAction(order))
  }

  function removePartner(partner: PartnerView) {
    if (window.confirm(`¿Eliminar «${partner.name}» de la landing?`)) {
      applyChange(() => deletePartnerAction(partner.id), editor?.id === partner.id)
    }
  }

  return (
    <div className="mt-7 space-y-6">
      <Button type="button" className="rounded-none" disabled={pending} onClick={() => showEditor()}>Agregar aliado</Button>
      {feedback && (
        <div role={feedback.success ? 'status' : 'alert'} className={feedback.success ? 'text-sm text-brand-cyan' : 'text-sm text-brand-pink-3'}>
          {feedback.messages.map((message, index) => <p key={index}>{message}</p>)}
        </div>
      )}
      {editor && (!editor.id || partnerToEdit) && (
        <form key={editor.id ?? 'new'} onSubmit={savePartner} className="border border-white/15 bg-white/[0.03] p-5">
          <fieldset disabled={pending} className="grid gap-4 sm:grid-cols-2">
            <legend className="mb-4 font-semibold text-white">{partnerToEdit ? `Editar ${partnerToEdit.name}` : 'Nuevo aliado'}</legend>
            <label className="grid gap-2 text-sm">Nombre
              <Input ref={nameField} name="name" defaultValue={partnerToEdit?.name} maxLength={120} required className="rounded-none" />
            </label>
            <label className="grid gap-2 text-sm">Tipo
              <select name="type" defaultValue={partnerToEdit?.type ?? 'SPONSOR'} className="min-h-9 border border-input bg-background px-3">
                <option value="SPONSOR">Patrocinador</option>
                <option value="ALIADO">Comunidad aliada o medio</option>
              </select>
            </label>
            <label className="grid gap-2 text-sm">Categoría del patrocinador (opcional)
              <Input name="category" list="niveles-patrocinio" defaultValue={partnerToEdit?.category ?? ''} maxLength={60} className="rounded-none" />
              <datalist id="niveles-patrocinio">{SPONSOR_LEVELS.map(level => <option key={level.id} value={level.name} />)}</datalist>
              <span className="text-white/65">«Principal» destaca la entidad en la página de sponsors.</span>
            </label>
            <label className="grid gap-2 text-sm">Enlace externo (opcional)
              <Input type="url" name="websiteUrl" defaultValue={partnerToEdit?.websiteUrl ?? ''} placeholder="https://" className="rounded-none" />
            </label>
            <div className="sm:col-span-2">
              <CmsImageField name="logo" label={partnerToEdit?.logoUrl ? 'Reemplazar logo (opcional)' : 'Logo (opcional)'} current={partnerToEdit?.logoUrl} />
              <p className="mt-2 text-sm text-white/65">Usa la versión para fondo claro, de preferencia con fondo transparente. Sin logo, se muestra el nombre.</p>
            </div>
            <div className="flex flex-wrap gap-3 sm:col-span-2">
              <Button type="submit" className="rounded-none">{pending ? 'Guardando…' : 'Guardar aliado'}</Button>
              <Button type="button" variant="outline" className="rounded-none" onClick={() => setEditor(null)}>Cancelar</Button>
            </div>
          </fieldset>
        </form>
      )}
      {partners.length ? (
        <ol className="divide-y divide-white/15 border-y border-white/15" aria-label="Orden de aliados">
          {partners.map((partner, index) => {
            const logo = publicImageSource(partner.logoUrl)
            return (
              <li key={partner.id} className="flex flex-wrap items-center gap-4 py-4">
                {logo
                  ? <Image src={logo} alt="" width={80} height={56} unoptimized className="h-14 w-20 bg-white object-contain p-1" />
                  : <span className="grid h-14 w-20 place-items-center border border-dashed border-white/30 text-center text-xs text-white/65">Falta el logo</span>}
                <div className="min-w-0 flex-1 break-words">
                  <p className="font-semibold">{partner.name}</p>
                  <p className="text-sm text-white/65">
                    {partner.type === 'ALIADO' ? 'Comunidad aliada o medio' : partner.category || 'Patrocinador'}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" size="sm" className="rounded-none" disabled={pending || index === 0} onClick={() => movePartner(index, index - 1)} aria-label={`Subir ${partner.name}`}>Subir</Button>
                  <Button type="button" variant="outline" size="sm" className="rounded-none" disabled={pending || index === partners.length - 1} onClick={() => movePartner(index, index + 1)} aria-label={`Bajar ${partner.name}`}>Bajar</Button>
                  <Button type="button" variant="outline" size="sm" className="rounded-none" disabled={pending} onClick={() => showEditor(partner.id)} aria-label={`Editar ${partner.name}`}>Editar</Button>
                  <Button type="button" variant="outline" size="sm" className="rounded-none" disabled={pending} onClick={() => removePartner(partner)} aria-label={`Eliminar ${partner.name}`}>Eliminar</Button>
                </div>
              </li>
            )
          })}
        </ol>
      ) : <p className="text-sm text-white/65">Aún no hay aliados registrados.</p>}
    </div>
  )
}
