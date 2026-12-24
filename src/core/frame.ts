import { H, W } from './scene.ts'

export const COVER_HOLDS = 3
const TALLEST = 78
const WIDEST = (90 * W) / H
const GAP = 5
/** Percent of a picture's height. The `float` keyframes in site.css move it this far each way. */
const DRIFT = 2

export function screensIn(ratios: readonly number[]): { height: number; gap: number } {
  const gap = ratios.length > 1 ? GAP : 0
  const room = WIDEST - gap * (ratios.length - 1)
  return { height: Math.min(TALLEST, room / ratios.reduce((sum, r) => sum + r, 0)), gap }
}

/** The share of a cover that must be on the screen before its pictures, `height` percent of it high, show by more than they drift. */
export const wakeAt = (height: number): number => ((100 - height) / 2 + (2 * DRIFT * height) / 100) / 100
