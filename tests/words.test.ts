import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { readWorks } from '../scripts/read-works.ts'
import type { Both } from '../src/core/entry.ts'

const works = readWorks()
const work = (slug: string) => works.find((w) => w.slug === slug)!

test('a work remade or finished in 2026 stands at the year it was first made, and says when the new version is from', () => {
  for (const [slug, year] of [['block-breaker', '2018'], ['laser-defender', '2018'], ['glitch-garden', '2018'], ['first-steps-in-unity', '2017'], ['datingapp', '2022'], ['screwman', '2015']]) {
    const { date, dateNote } = work(slug!)
    assert.equal(date, year, slug)
    assert.match((dateNote as Both).zh, /2026 年/, slug)
    assert.match((dateNote as Both).en, /2026/, slug)
  }
})

test('the English words say so when a picture or a clip is in Chinese', () => {
  const inChinese = ['block-breaker', 'datingapp', 'glitch-garden', 'kinder-track', 'laser-defender', 'ledgerly', 'linux-kernel-support', 'nonnai', 'screwman', 'socktuto']
  for (const slug of inChinese) {
    const { images, clip } = work(slug) as unknown as { images: Both[]; clip?: Both }
    for (const { en } of [...images, ...(clip ? [clip] : [])]) assert.match(en, /Chinese/, `${slug}: ${en}`)
  }
  const { images, clip } = work('first-steps-in-unity') as unknown as { images: (Both & { file: string })[]; clip: Both[] }
  // text101's picture shows its English story.
  for (const { en } of [...images.filter((i) => !i.file.includes('text101')), ...clip]) assert.match(en, /Chinese/)
})

test('nonnai says in English that its demo is in Chinese, and that its two test scores do not compare', () => {
  const w = work('nonnai')
  assert.match((w.demoNote as Both).en, /in Chinese/)
  const [trained] = (w.learned as Both[]).filter((l) => /30/.test(l.en))
  assert.match(trained!.zh, /30 題.*33 題.*不能.*比/)
  assert.match(trained!.en, /30 questions.*33.*do not compare/)
})

test('no work sends the reader to a raw GIF', () => {
  assert.deepEqual(works.filter((w) => /\]\([^)]*\.gif\)/.test(JSON.stringify(w))).map((w) => w.slug), [])
})

test('a page has a code section only when there is code to show', () => {
  for (const w of works) if (w.code) assert.ok((w.code as { text?: string }).text, w.slug)
})

test('the OSTEP article title says measured again, not weight', () => {
  const title = readFileSync(join(import.meta.dirname, '../src/content/writing/measuring-again/zh.md'), 'utf8').match(/^title: (.*)$/m)![1]!
  assert.match(title, /重新量/)
  assert.doesNotMatch(title, /重量/)
})
