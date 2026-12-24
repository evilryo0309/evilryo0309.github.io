import { getCollection, type CollectionEntry } from 'astro:content'
import type { Both } from './core/entry.ts'
import { pairWriting, type Kind, type Piece } from './core/writing.ts'
import type { DayRange } from './core/timeline.ts'
import { placeWorks, type Placed } from './core/wall.ts'

export type Work = Placed<CollectionEntry<'works'>['data'] & { slug: string; href: string }>

export async function loadWorks(): Promise<{ works: Work[]; range: DayRange }> {
  return placeWorks((await getCollection('works')).map((e) => ({ ...e.data, slug: e.id, href: `/work/${e.id}/` })))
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
