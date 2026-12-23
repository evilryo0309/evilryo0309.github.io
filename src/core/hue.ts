import { range } from './kit.ts'

const STEP = 15

export const hueApart = (a: number, b: number): number => Math.abs(((((a - b) % 360) + 540) % 360) - 180)

export function hueBeside(neighbours: readonly number[]): number {
  const wheel = range(360 / STEP).map((i) => i * STEP)
  const room = (hue: number) => Math.min(...neighbours.map((n) => hueApart(hue, n)))
  return wheel.reduce((best, hue) => (room(hue) > room(best) ? hue : best))
}
