/**
 * Logica pura del carrusel de alianzas: reparte las entidades en dos filas y
 * repite cada fila hasta cubrir el ancho de pantalla, de modo que el recorrido
 * de 0 a -50% de la pista resulte continuo.
 */

/** Cantidad minima de tarjetas por mitad de la pista para cubrir pantallas anchas. */
export const MIN_CARDS_PER_HALF = 10;

/** Con menos entidades que este valor se usa una sola fila. */
export const MIN_PARTNERS_FOR_TWO_ROWS = 4;

/** Reparte los elementos de forma alternada entre las filas, conservando el orden. */
export function splitIntoRows<T>(items: readonly T[]): T[][] {
  if (items.length === 0) return [];
  if (items.length < MIN_PARTNERS_FOR_TWO_ROWS) return [[...items]];

  const first: T[] = [];
  const second: T[] = [];
  items.forEach((item, index) => (index % 2 === 0 ? first : second).push(item));
  return [first, second];
}

/** Repite la lista las veces necesarias para alcanzar `minimum` elementos. */
export function repeatToFill<T>(items: readonly T[], minimum = MIN_CARDS_PER_HALF): T[] {
  if (items.length === 0) return [];
  const copies = Math.ceil(minimum / items.length);
  return Array.from({ length: copies }, () => items).flat();
}
