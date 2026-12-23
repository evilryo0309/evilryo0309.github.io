import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { readWorks } from '../scripts/read-works.ts'
import type { Both } from '../src/core/entry.ts'

const FIRST_MADE = {
  zombier: '2014', screwman: '2015', 'first-steps-in-unity': '2017', 'block-breaker': '2018', 'glitch-garden': '2018', 'laser-defender': '2018', datingapp: '2022', socktuto: '2022',
}

test('a work made years ago and remade in 2026 stands at the year it was first made, and says what 2026 added', () => {
  for (const [slug, year] of Object.entries(FIRST_MADE)) {
    const { date, dateNote } = work(slug)
    const note = dateNote as Both
    assert.equal(date.slice(0, 4), year, slug)
    assert.match(note.zh, /2026 年/, slug)
    assert.match(note.en, /2026/, slug)
  }
})

const IN_CHINESE = ['block-breaker', 'datingapp', 'first-steps-in-unity', 'glitch-garden', 'kinder-track', 'laser-defender', 'ledgerly', 'linux-kernel-support', 'nonnai', 'screwman', 'socktuto', 'zombier']
const IN_ENGLISH = ['text101.png']

test('the English caption says so when a picture or a clip is in Chinese', () => {
  const silent = IN_CHINESE.flatMap((slug) => {
    const { images, clip } = work(slug) as unknown as { images: (Both & { file: string })[]; clip?: (Both & { file: string }) | (Both & { file: string })[] }
    return [...images, ...[clip ?? []].flat()]
      .filter((i) => !IN_ENGLISH.some((name) => i.file.endsWith(name)) && !/Chinese/.test(i.en))
      .map((i) => i.file.split('/').at(-1))
  })
  assert.deepEqual(silent, [])
})

test('no article title sets 重 next to 量 where it would read as the word for weight', () => {
  const title = readFileSync(join(import.meta.dirname, '../src/content/writing/measuring-again/zh.md'), 'utf8').match(/^title: (.*)$/m)![1]!
  assert.match(title, /重新量/)
  assert.doesNotMatch(title, /重量/)
})
