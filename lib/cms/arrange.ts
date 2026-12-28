import { z } from 'zod'

/** Cambio sobre una lista del CMS sin abrir su formulario. */
export const arrangeSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('move'), index: z.number().int().min(0), offset: z.union([z.literal(-1), z.literal(1)]) }),
  z.object({ type: z.literal('delete'), index: z.number().int().min(0) }),
])
export type ArrangeChange = z.infer<typeof arrangeSchema>

/** Aplica el cambio a una copia de la lista; null si no es posible o la dejaría con menos de `min` piezas. */
export function arrange<T>(items: readonly T[], change: ArrangeChange, min: number): T[] | null {
  if (change.index >= items.length) return null
  if (change.type === 'delete') return items.length > min ? items.filter((_, index) => index !== change.index) : null
  const target = change.index + change.offset
  if (target < 0 || target >= items.length) return null
  const next = [...items]
  ;[next[change.index], next[target]] = [next[target], next[change.index]]
  return next
}
