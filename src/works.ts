import { getCollection, type CollectionEntry } from 'astro:content'
import type { Both } from './core/entry.ts'
import { hueBeside } from './core/hue.ts'
import { pairWriting, type Kind, type Piece } from './core/writing.ts'
import { dayNumber, hueOf, type DayRange } from './core/timeline.ts'

export type Work = CollectionEntry<'works'>['data'] & {
  slug: string
  href: string
  day: number
  year: number
  hue: number
  coverHue: number
}

export async function loadWorks(): Promise<{ works: Work[]; range: DayRange }> {
  const entries = (await getCollection('works')).sort((a, b) => b.data.date.localeCompare(a.data.date) || a.id.localeCompare(b.id))
  const days = entries.map((e) => dayNumber(e.data.date))
  const range = { first: Math.min(...days), last: Math.max(...days) }
  const hues: number[] = []
  entries.forEach((e, i) => {
    const beside = [hues[i - 1], entries[i + 1]?.data.cover.hue].filter((h) => h !== undefined)
    hues.push(e.data.cover.hue ?? hueBeside(beside))
  })
  return {
    range,
    works: entries.map((e, i) => ({ ...e.data, slug: e.id, href: `/work/${e.id}/`, day: days[i]!, year: Number(e.data.date.slice(0, 4)), hue: Math.round(hueOf(days[i]!, range)), coverHue: hues[i]! })),
  }
}

export async function loadWriting(works: readonly Work[]): Promise<Piece[]> {
  const files = await getCollection('writing')
  return pairWriting(files.map((f) => ({ id: f.id, ...f.data })), works.map((w) => w.slug))
}

export async function writingPaths(kind: Kind) {
  const { works } = await loadWorks()
  const pieces = (await loadWriting(works)).filter((p) => p.kind === kind)
  return pieces.map((p) => ({ params: { slug: p.slug }, props: { p, w: works.find((w) => w.slug === p.work)! } }))
}

export const stackLine = (w: Work): Both => ({
  zh: w.stack.map((s) => (typeof s === 'string' ? s : s.zh)).join('、'),
  en: w.stack.map((s) => (typeof s === 'string' ? s : s.en)).join(', '),
})
