import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { readWorks } from '../scripts/read-works.ts'
import { plays } from '../src/core/play.ts'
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

const IN_CHINESE = ['block-breaker', 'datingapp', 'first-steps-in-unity', 'glitch-garden', 'kinder-track', 'laser-defender', 'ledgerly', 'linux-kernel-support', 'nonnai', 'one-screw', 'screwman', 'socktuto', 'three-shops', 'zombier']
interface Picture extends Both { file: string; fileEn?: string }

test('the English caption says so when a picture or a clip is in Chinese', () => {
  const silent = IN_CHINESE.flatMap((slug) => {
    const { images, clip } = work(slug) as unknown as { images: Picture[]; clip?: Picture | Picture[] }
    return [...images, ...[clip ?? []].flat()]
      .filter((i) => !i.fileEn && !/Chinese/.test(i.en))
      .map((i) => i.file.split('/').at(-1))
  })
  assert.deepEqual(silent, [])
})

const WITH_AN_ENGLISH_MODE = ['block-breaker', 'first-steps-in-unity', 'glitch-garden', 'kinder-track', 'laser-defender', 'ledgerly', 'nonnai', 'one-screw', 'screwman', 'three-shops', 'zombier']
const TALKS_IN_CHINESE = ['ledgerly-claude.png']

test('a still of an app that speaks English shows it in English on the English page', () => {
  const missing = WITH_AN_ENGLISH_MODE.flatMap((slug) => {
    const images = work(slug).images as Picture[]
    assert.ok(images.length, slug)
    return images.map(({ file, fileEn }) => (fileEn ?? file).split('/').at(-1)!).filter((name) => !name.endsWith('-en.png') && !TALKS_IN_CHINESE.includes(name))
  })
  assert.deepEqual(missing, [])
})

test('nonnai opens its demo in the language of the page, says which language the answers are in, and why its two sets of scores do not compare', () => {
  const nonnai = work('nonnai') as unknown as Parameters<typeof plays>[0] & { demoNote: Both; learned: Both[] }
  assert.deepEqual(plays(nonnai), [{ zh: '/demos/nonnai/', en: '/demos/nonnai/?lang=en' }])
  assert.match(nonnai.demoNote.zh, /回答.*中文.*英文摘要/)
  assert.match(nonnai.demoNote.en, /answers are in Chinese.*English summar/)
  assert.doesNotMatch(nonnai.demoNote.en, /demo is in Chinese|by hand|I wrote/)
  assert.doesNotMatch(nonnai.demoNote.zh, /手寫|我寫/)
  const trained = nonnai.learned.find((l) => l.zh.includes('訓練'))!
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

test('a note beside a date is one or more whole sentences', () => {
  const fragments = works.flatMap(({ slug, dateNote }) => {
    const note = dateNote as Both | undefined
    return note && !(/^[A-Z0-9].*\.$/.test(note.en) && /。$/.test(note.zh)) ? [slug] : []
  })
  assert.deepEqual(fragments, [])
})

test('rebel.software shows a picture of the live site, and the English caption says it is in Chinese', () => {
  const { images } = work('rebel-software') as unknown as { images?: Both[] }
  assert.deepEqual((images ?? []).map((i) => /Chinese/.test(i.en)), [true])
})

test('MASM-tools lists nothing under what I made, because other people wrote the tools', () => {
  const { zh, en, built } = work('masm-tools')
  assert.equal(built, undefined)
  assert.match(zh, /別人寫的/)
  assert.match(en, /Other people wrote/)
})

test('ZombieR says the graveyard is new, and does not say its scene is as it was', () => {
  const { zh, en } = work('zombier')
  assert.match(zh, /墓園.*都是新的/)
  assert.match(en, /so is the graveyard clock/)
  assert.doesNotMatch(zh, /照舊/)
  assert.doesNotMatch(en, /as they were/)
})

test('ScrewMan calls what is left after a division the remainder', () => {
  assert.doesNotMatch(JSON.stringify(work('screwman')), /its rest after/)
})

test('nonnai names each model as its article does', () => {
  const said = JSON.stringify(work('nonnai'))
  const article = readFileSync(join(import.meta.dirname, '../src/content/writing/check-every-number/en.md'), 'utf8')
  for (const model of ['Qwen3.5-4B', 'Qwen3.5-9B', 'Llama-Breeze2-8B']) {
    assert.ok(article.includes(model), model)
    assert.ok(said.includes(model), model)
  }
  assert.doesNotMatch(said, /qwen|(?<!Llama-)Breeze/)
})

test('the Linux kernel summary gives the unit of its longest support', () => {
  assert.match(work('linux-kernel-support').en, /3\.2, got 76 months\./)
})

test('Laser Defender shows the aimed shot as its game fires it now, at the pace of the field', () => {
  const { text } = work('laser-defender').code as { text: string }
  assert.equal(text.trimEnd().split('\n').at(-1), 'Shoot(shooter, lean, AimedSpeed * Field.AimedPace, true, What.AimedBolt, log);')
})

test('One Screw is a highlight that opens in the language of the page, and says that agents wrote the code', () => {
  const { highlight, repo, built, ...rest } = work('one-screw')
  assert.deepEqual([highlight, repo], [true, 'https://github.com/evilryo0309/one-screw'])
  assert.deepEqual(plays(rest as Parameters<typeof plays>[0]), [{ zh: '/demos/one-screw/', en: '/demos/one-screw/?lang=en' }])
  assert.ok((built as Both[]).some(({ zh, en }) => /agent 寫/.test(zh) && /agents wrote/.test(en)))
})

test('One Screw shows both of its looks, on a phone and on a computer', () => {
  const { images } = work('one-screw') as unknown as { images: Both[] }
  for (const [look, device] of [['White paper', 'phone'], ['White paper', 'computer'], ['Night lanterns', 'phone'], ['Night lanterns', 'computer']] as const) {
    assert.ok(images.some(({ en }) => en.includes(look) && en.includes(device)), `${look} on a ${device}`)
  }
})

test('Three Shops is listed, not a highlight, and links its result page and its source in both languages', () => {
  const { highlight, repo, zh, en, demo } = work('three-shops')
  assert.deepEqual({ highlight, repo, demo }, { highlight: undefined, repo: 'https://github.com/evilryo0309/three-shops', demo: undefined })
  for (const said of [zh, en]) assert.match(said, /\[[^\]]+\]\(\/three-shops\/\)/)
})

test('Three Shops says that the result is too close to call, and that this does not make the three equal', () => {
  const { zh, en, learned } = work('three-shops') as unknown as Both & { learned: Both[] }
  assert.match(zh, /分不出來/)
  assert.match(en, /too close to call/)
  assert.ok(learned.some(({ zh, en }) => /不等於三種一樣好/.test(zh) && /does not mean that the three are equal/.test(en)))
})

test('Three Shops shows its result page on a phone and on a computer', () => {
  const { images } = work('three-shops') as unknown as { images: Both[] }
  assert.deepEqual(images.map(({ en }) => en.match(/phone|computer/)?.[0]), ['phone', 'computer'])
})
