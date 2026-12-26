export interface Label { x: number; top: number }
/** Pushes tags apart sideways until each has room for its bar and marks. Tags at different heights stay where they are, and
 * the push fades in, so nothing jumps while the camera moves. */
export function spread<T extends Label>(labels: readonly T[], room = 86, tall = 52): T[] {
  const row = labels.map(one => ({ ...one })).sort((a, b) => a.x - b.x)
  // A few passes, because moving one pair can crowd the next.
  for (let pass = 0; pass < 4; pass++) for (let i = 1; i < row.length; i++) {
    const a = row[i - 1]!, b = row[i]!, level = Math.min(1, Math.max(0, (tall - Math.abs(a.top - b.top)) / 12)), push = Math.max(0, room - (b.x - a.x)) * level / 2
    a.x -= push; b.x += push
  }
  return row
}
