import type { Both } from './entry.ts'

const ENGLISH = 140
const CHINESE = 60

/** The whole sentences or words of a text that fit in `most` characters. */
function fit(text: string, lang: string, granularity: 'sentence' | 'word', most: number): string {
  let kept = ''
  for (const { segment } of new Intl.Segmenter(lang, { granularity }).segment(text)) {
    if ((kept + segment).trimEnd().length > most) break
    kept += segment
  }
  return kept.trimEnd()
}

const lead = (text: string, lang: string, most: number) =>
  fit(text, lang, 'sentence', most) || `${fit(text, lang, 'word', most - 1).replace(/[,，、]$/, '')}…`

/** A link preview is read without running the page, so it cannot know the language and gives both. */
export const shareText = ({ zh, en }: Both): string => `${lead(en, 'en', ENGLISH)} ${lead(zh, 'zh', CHINESE)}`

export function shareTitle({ zh, en }: Both): string {
  const name = en.replace(' | Ian Ho', '')
  return zh.startsWith(name) ? zh : `${name}｜${zh}`
}

export const sharePicture = (page: string): string => `/share${page.replace(/\/$/, '')}.png`
