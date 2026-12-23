import { isAgreed } from './agreed.ts'

export type Visibility = 'public' | 'private' | 'unpublished'
export interface Both { zh: string; en: string }
export interface Entry extends Both {
  name: string
  date: string
  visibility: Visibility
  repo?: string | undefined
  [field: string]: unknown
}

export function entryProblems(entry: Entry): string[] {
  const { name, date, visibility, repo } = entry
  const problems: string[] = []
  if (visibility === 'public' && !repo) problems.push(`${name} is public, so it needs its repo link`)
  if (visibility !== 'public' && /github\.com/i.test(JSON.stringify(entry))) problems.push(`${name} is ${visibility}, so it must not link to a repo`)
  if (!isAgreed(name, date)) problems.push(`${name} is not on the list of agreed works (src/core/agreed.ts)`)
  return problems
}
