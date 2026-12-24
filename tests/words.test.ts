import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { readWorks } from '../scripts/read-works.ts'
import type { Both } from '../src/core/entry.ts'

const works = readWorks()
const work = (slug: string) => works.find((w) => w.slug === slug)!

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
interface Picture extends Both { file: string; fileEn?: string }

test('the English caption says so when a picture or a clip is in Chinese', () => {
  const silent = IN_CHINESE.flatMap((slug) => {
    const { images, clip } = work(slug) as unknown as { images: Picture[]; clip?: Picture | Picture[] }
    return [...images, ...[clip ?? []].flat()]
      .filter((i) => !i.fileEn && !IN_ENGLISH.some((name) => i.file.endsWith(name)) && !/Chinese/.test(i.en))
      .map((i) => i.file.split('/').at(-1))
  })
  assert.deepEqual(silent, [])
})

const WITH_AN_ENGLISH_MODE = ['block-breaker', 'first-steps-in-unity', 'glitch-garden', 'kinder-track', 'laser-defender', 'ledgerly', 'nonnai', 'screwman', 'zombier']
const TALKS_IN_CHINESE = ['ledgerly-claude.png']

test('a still of an app that speaks English shows it in English on the English page', () => {
  const missing = WITH_AN_ENGLISH_MODE.flatMap((slug) => {
    const images = work(slug).images as Picture[]
    assert.ok(images.length, slug)
    return images.map(({ file, fileEn }) => (fileEn ?? file).split('/').at(-1)!).filter((name) => !name.endsWith('-en.png') && ![...IN_ENGLISH, ...TALKS_IN_CHINESE].includes(name))
  })
  assert.deepEqual(missing, [])
})

test('nonnai says in English that its demo is in Chinese, and why its two sets of scores do not compare', () => {
  const { demoNote, learned } = work('nonnai') as unknown as { demoNote: Both; learned: Both[] }
  assert.match(demoNote.en, /in Chinese/)
  const trained = learned.find((l) => l.zh.includes('訓練'))!
  assert.match(trained.zh, /30 題.*不能.*33 題.*比/)
  assert.match(trained.en, /30 questions.*do not compare.*33/)
})

test('rebel.software says which part was mine', () => {
  const built = work('rebel-software').built as Both[]
  assert.ok(built.some(({ zh, en }) => /主要是我做的/.test(zh) && /my work/.test(en)))
})

test('a page has a code section only when there is code to show', () => {
  assert.deepEqual(works.filter((w) => w.code && !(w.code as { text?: string }).text).map((w) => w.slug), [])
})

test('no article title sets 重 next to 量 where it would read as the word for weight', () => {
  const title = readFileSync(join(import.meta.dirname, '../src/content/writing/measuring-again/zh.md'), 'utf8').match(/^title: (.*)$/m)![1]!
  assert.match(title, /重新量/)
  assert.doesNotMatch(title, /重量/)
})
