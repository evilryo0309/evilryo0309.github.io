import { H, W } from './scene.ts'

const TALLEST = 78
const WIDEST = (90 * W) / H
const GAP = 5

export function screensIn(ratios: readonly number[]): { height: number; gap: number } {
  const gap = ratios.length > 1 ? GAP : 0
  const room = WIDEST - gap * (ratios.length - 1)
  return { height: Math.min(TALLEST, room / ratios.reduce((sum, r) => sum + r, 0)), gap }
}
