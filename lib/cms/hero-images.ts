import { z } from 'zod'
import { publicImageSource } from './image-source.ts'

const safeImageSource = z.string().max(500).refine(value => publicImageSource(value) !== null)

export const heroImageSchema = z.object({
  src: safeImageSource,
  alt: z.string().trim().max(180),
  caption: z.string().trim().max(120),
})
export type HeroImage = z.infer<typeof heroImageSchema>

export const defaultHeroImages: HeroImage[] = [
  { src: '/fotos/hero-3.webp', alt: 'Participantes de un evento en la UNI saludan juntos frente al escenario', caption: 'Aquí empieza tu equipo.' },
  { src: '/fotos/proyecto-3.webp', alt: 'Una participante comparte su propuesta ante el público', caption: 'Tu idea merece escucharse.' },
  { src: '/fotos/hero-2.webp', alt: 'Participantes comparten un momento de celebración con música en la UNI', caption: 'Ideas que nos reúnen.' },
  { src: '/fotos/hero-1.webp', alt: 'La comunidad reunida frente al escenario de la UNI', caption: 'Una comunidad. Muchas posibilidades.' },
  { src: '/campus/uni-edificio-principal.png', alt: '', caption: '' },
]

export const heroImagesSchema = z.array(heroImageSchema).length(defaultHeroImages.length)
