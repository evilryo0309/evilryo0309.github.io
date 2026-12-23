import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readWorks } from '../scripts/read-works.ts'

test('a work file gives its slug and a plain date, however the date is written', () => {
  const dir = mkdtempSync(join(tmpdir(), 'works-'))
  for (const [slug, date] of [['a', '2027-02-14'], ['b', "'2027-02-15'"], ['c', '2014']]) writeFileSync(join(dir, `${slug}.yaml`), `name: ${slug}\ndate: ${date}\n`)
  assert.deepEqual(readWorks(dir).map((w) => [w.slug, w.date]), [['a', '2027-02-14'], ['b', '2027-02-15'], ['c', '2014']])
  rmSync(dir, { recursive: true })
})
