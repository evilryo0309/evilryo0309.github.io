import type { Both } from './entry.ts'

export type Kind = 'article' | 'case'
export interface WritingFile { id: string; title: string; summary: string; found?: string | undefined; kind?: Kind | undefined; work?: string | undefined; date?: string | undefined }
export interface Piece { slug: string; href: string; kind: Kind; work: string; date: string; title: Both; summary: Both; found: Both }

const HOME: Record<Kind, string> = { article: 'articles', case: 'cases' }

export function pairWriting(files: readonly WritingFile[], works: readonly string[]): Piece[] {
  const byId = new Map(files.map((f) => [f.id, f]))
  const slugs = [...new Set(files.map((f) => f.id.replace(/\/[^/]*$/, '')))]
  return slugs.map((slug) => {
    const zh = byId.get(`${slug}/zh`)
    const en = byId.get(`${slug}/en`)
    if (!zh || !en) throw new Error(`writing: ${slug} needs both zh.md and en.md`)
    const { kind, work, date } = zh
    if (!kind || !work || !date) throw new Error(`writing: ${slug}/zh.md needs kind, work and date`)
    if (!works.includes(work)) throw new Error(`writing: ${slug}/zh.md is about ${work}, which is not a work here`)
    if (!zh.found !== !en.found) throw new Error(`writing: ${slug} needs found in both languages, or in neither`)
    return {
      slug, href: `/${HOME[kind]}/${slug}/`, kind, work, date,
      title: { zh: zh.title, en: en.title }, summary: { zh: zh.summary, en: en.summary }, found: { zh: zh.found ?? zh.summary, en: en.found ?? en.summary },
    }
  }).sort((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug))
}
