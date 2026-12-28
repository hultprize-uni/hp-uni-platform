// Esquemas de las personas y equipos que se muestran en la landing: organización y ganadores.
import { z } from 'zod'

const text = (max: number) =>
  z.string().trim().min(1, 'Completa este campo.').max(max, `Este campo admite hasta ${max} caracteres.`)

const linkedinUrl = z.string().trim().max(500).refine(value => {
  if (!value) return true
  const url = URL.parse(value)
  return url?.protocol === 'https:' && (url.hostname === 'linkedin.com' || url.hostname.endsWith('.linkedin.com'))
    && !url.username && !url.password && !url.port && url.pathname !== '/'
}, 'Usa un enlace de LinkedIn que empiece con https://').transform(value => value || null)

export const organizerSchema = z.object({
  name: text(120),
  role: text(120),
  group: z.enum(['CAMPUS', 'AREA'], { message: 'Elige una ubicación.' }),
  linkedinUrl,
})

export const winnerSchema = z.object({
  edition: z.coerce.number().int().min(2000, 'Ingresa un año válido.').max(2099, 'Ingresa un año válido.'),
  place: z.coerce.number().int().min(1, 'El puesto va de 1 a 10.').max(10, 'El puesto va de 1 a 10.'),
  teamName: text(120),
  description: text(600),
  linkedinUrl,
})
