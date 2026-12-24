/** Test Exclusion: file reading; the rules are in src/core/site-check.ts. */
import { readFileSync, readdirSync } from 'node:fs'
import { join, sep } from 'node:path'
import { shareProblems, siteProblems } from '../src/core/site-check.ts'
import { readWorks } from './read-works.ts'

const dist = join(import.meta.dirname, '../dist')
const works = readWorks()
const files = new Map(
  readdirSync(dist, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => {
      const path = join(f.parentPath, f.name)
      const readable = /\.(html|css|js|svg|xml|json|txt)$/.test(f.name)
      return [path.slice(dist.length + 1).split(sep).join('/'), readable ? readFileSync(path, 'utf8') : '']
    }),
)

const problems = [...siteProblems(files, works), ...shareProblems(files)]
for (const p of problems) console.error(`✗ ${p}`)
if (problems.length) process.exit(1)
console.log(`✓ ${works.length} works on ${[...files.keys()].filter((f) => f.endsWith('.html')).length} pages; every link within the site opens and every work is an agreed one`)
