import { readFileSync, readdirSync } from 'node:fs'
import { basename, join } from 'node:path'
import { parse } from 'yaml'
import type { Entry } from '../src/core/entry.ts'
import type { ShownWork } from '../src/core/site-check.ts'

export type WorkFile = Entry & ShownWork

export const readWorks = (dir = join(import.meta.dirname, '../src/content/works')): WorkFile[] =>
  readdirSync(dir).map((file) => {
    const entry = parse(readFileSync(join(dir, file), 'utf8'))
    return { ...entry, slug: basename(file, '.yaml'), date: String(entry.date) }
  })
