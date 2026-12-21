/** What the crosshair target says in words. */

/**
 * One sentence on where enemies show up: above the crosshair three times in four or more means it
 * sits low; otherwise the advice is the general one.
 */
export function placementAdvice(marks: readonly { x: number; y: number }[]): string {
  const share = marks.length ? Math.round((marks.filter((mark) => mark.y > 0).length / marks.length) * 4) : 0
  return share >= 3
    ? `Enemies show up above your crosshair ${share} times in 4. Aim a little higher.`
    : 'Enemies show up all around your crosshair. Keep it at head height.'
}
