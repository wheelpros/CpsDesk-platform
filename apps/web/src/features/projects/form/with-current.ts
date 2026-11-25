/** A saved choice stays offered even when it fell out of the list, so saving never drops it. */
export function withCurrent<T extends { id: string; name: string }>(
  list: readonly T[],
  current?: T,
) {
  return current && !list.some((item) => item.id === current.id) ? [current, ...list] : [...list];
}
