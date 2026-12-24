import { hueBeside } from './hue.ts'
import { dayNumber, hueOf, type DayRange } from './timeline.ts'

interface Hung { slug: string; date: string; cover: { hue?: number | undefined } }
export type Placed<T> = T & { day: number; year: number; hue: number; coverHue: number }

/** Newest first. A cover without a hue of its own takes one that stands out from the covers beside it. */
export function placeWorks<T extends Hung>(entries: readonly T[]): { works: Placed<T>[]; range: DayRange } {
  const sorted = [...entries].sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug))
  const days = sorted.map((e) => dayNumber(e.date))
  const range = { first: Math.min(...days), last: Math.max(...days) }
  const hues: number[] = []
  sorted.forEach((e, i) => {
    const beside = [hues[i - 1], sorted[i + 1]?.cover.hue].filter((h) => h !== undefined)
    hues.push(e.cover.hue ?? hueBeside(beside))
  })
  return { range, works: sorted.map((e, i) => ({ ...e, day: days[i]!, year: Number(e.date.slice(0, 4)), hue: Math.round(hueOf(days[i]!, range)), coverHue: hues[i]! })) }
}
