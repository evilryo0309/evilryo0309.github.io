import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readWorks } from '../scripts/read-works.ts'
import { AGREED, AGREED_ON } from '../src/core/agreed.ts'
import { entryProblems } from '../src/core/entry.ts'

const works = readWorks()

test('the works up to the agreement are exactly the agreed ones', () => {
  const upToThen = works.filter((w) => w.date <= AGREED_ON).map((w) => w.name)
  assert.deepEqual(upToThen.sort(), [...AGREED].sort())
})

for (const w of works) {
  test(`${w.slug}: keeps the rules for private and agreed works`, () => {
    assert.deepEqual(entryProblems(w), [])
  })
}

test('no work links to this site by its full address, which opens nothing before the site is live', () => {
  const linked = works.filter((w) => /https?:\/\/evilryo0309\.github\.io/i.test(JSON.stringify(w)))
  assert.deepEqual(linked.map((w) => w.slug), [])
})

test('no work sends the reader to a bare GIF file', () => {
  const linked = works.filter((w) => /\]\([^)]*\.gif\)/.test(JSON.stringify(w)))
  assert.deepEqual(linked.map((w) => w.slug), [])
})

test('the scheduler experiment stands at the date Ian gave it', () => {
  assert.equal(works.find((w) => w.slug === 'linux-scheduler')?.date, '2026-05-30')
})

test('no two works share a drawn cover', () => {
  const scenes = works.flatMap((w) => (w.cover as { scene?: string } | undefined)?.scene ?? [])
  assert.equal(new Set(scenes).size, scenes.length)
})
