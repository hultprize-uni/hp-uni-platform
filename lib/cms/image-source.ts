export function publicImageSource(value?: string | null): string | null {
  if (!value) return null
  if (/^\/(?![\\/])[\w./-]+$/.test(value)) return value

  const url = URL.parse(value)
  if (!url || url.username || url.password) return null
  if (url.protocol === 'https:') return url.href

  // Supabase local usa HTTP. Solo se permite su origen configurado y su ruta pública de archivos.
  const localSupabase = URL.parse(process.env.NEXT_PUBLIC_SUPABASE_URL ?? '')
  return url.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(url.hostname)
    && url.origin === localSupabase?.origin && url.pathname.startsWith('/storage/v1/object/public/')
    ? url.href
    : null
}
