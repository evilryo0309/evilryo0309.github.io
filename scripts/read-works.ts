import { readFileSync, readdirSync } from 'node:fs'
import { basename, join } from 'node:path'
import { parse } from 'yaml'
import type { Entry } from '../src/core/entry.ts'
import type { ShownWork } from '../src/core/site-check.ts'
import type { WritingFile } from '../src/core/writing.ts'

export type WorkFile = Entry & ShownWork

export const readWorks = (dir = join(import.meta.dirname, '../src/content/works')): WorkFile[] =>
  readdirSync(dir).map((file) => {
    const entry = parse(readFileSync(join(dir, file), 'utf8'))
    return { ...entry, slug: basename(file, '.yaml'), date: String(entry.date) }
  })

export const readWriting = (dir = join(import.meta.dirname, '../src/content/writing')): (WritingFile & { text: string })[] =>
  readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((file) => /[\\/](zh|en)\.md$/.test(file)).map((file) => {
    const [, head, text] = readFileSync(join(dir, file), 'utf8').match(/^---\r?\n(.*?)\r?\n---\r?\n(.*)$/s)!
    return { ...parse(head!), id: file.replace(/\.md$/, '').replaceAll('\\', '/'), text: text! }
  })
