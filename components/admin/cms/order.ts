/** Copia de la lista con dos posiciones intercambiadas. */
export function swapped<T>(items: readonly T[], from: number, to: number): T[] {
  const next = [...items];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}
