import type { Both } from './entry.ts'
import type { Kind } from './writing.ts'

const WORDS = {
  gif: { zh: '一段操作短片', en: 'A short clip of it in use' },
  demo: { zh: '可以在瀏覽器裡玩的 demo', en: 'A demo you can try in the browser' },
  pictures: { zh: '畫面', en: 'Pictures' },
  article: { zh: '一篇文章', en: 'An article' },
  case: { zh: '一頁個案，寫它背後的決定', en: 'A case page on the decisions behind it' },
  learned: { zh: '學到什麼', en: 'What I learned' },
  work: { zh: '作品本身', en: 'The work itself' },
} as const satisfies Record<string, Both>

export type Pending = keyof typeof WORDS
export const PENDING = Object.keys(WORDS) as [Pending, ...Pending[]]

interface Waiting { pending: readonly (Pending | Both)[]; demo?: string | undefined; clip?: unknown; images: readonly unknown[]; learned: readonly unknown[] }

export function gaps({ pending, demo, clip, images, learned }: Waiting, written: readonly Kind[]): Both[] {
  const here = new Set<Pending | Both>(written)
  if (demo) here.add('demo')
  if (clip) here.add('gif')
  if (images.length) here.add('pictures')
  if (learned.length) here.add('learned')
  return pending.filter((gap) => !here.has(gap)).map((gap) => (typeof gap === 'string' ? WORDS[gap] : gap))
}
