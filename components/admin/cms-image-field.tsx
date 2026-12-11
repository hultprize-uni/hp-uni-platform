'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { Input } from '@/components/ui/input'
import { publicImageSource } from '@/lib/cms/image-source'

export function CmsImageField({ name, label, current, required = false }: {
  name: string
  label: string
  current?: string | null
  required?: boolean
}) {
  const [preview, setPreview] = useState<string | null>(null)
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])
  const source = preview ?? publicImageSource(current)

  return (
    <div className="space-y-2">
      <label className="grid gap-2 text-sm">
        {label}
        <Input name={name} type="file" accept="image/png,image/jpeg,image/webp" required={required} className="rounded-none" onChange={event => {
          const file = event.currentTarget.files?.[0]
          setPreview(file ? URL.createObjectURL(file) : null)
        }} />
      </label>
      <p className="text-sm text-white/65">PNG, JPG o WebP, hasta 2 MB.</p>
      {source && (
        <Image src={source} alt={preview ? 'Vista previa del archivo seleccionado' : 'Imagen actual'} width={240} height={144} unoptimized className="h-32 max-w-full border border-white/15 bg-black/20 object-contain" />
      )}
    </div>
  )
}
