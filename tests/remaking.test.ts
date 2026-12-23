import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readWorks } from '../scripts/read-works.ts'

const works = readWorks()

test('only ZombieR is marked as being remade', () => {
  assert.deepEqual(works.filter((w) => w.remaking).map((w) => w.name), ['ZombieR'])
})

test('ZombieR from 2014 and ScrewMan from 2015 are the oldest on the wall', () => {
  const oldest = works.toSorted((a, b) => a.date.localeCompare(b.date)).slice(0, 2)
  assert.deepEqual(oldest.map((w) => [w.name, w.date]), [['ZombieR', '2014'], ['ScrewMan', '2015']])
})

test('a work being remade shows no picture as if it were the original', () => {
  for (const w of works.filter((w) => w.remaking)) assert.equal(w.images, undefined, w.name)
})

test('each of the two oldest works says what kind of game it was, in both languages', () => {
  const said = (name: string) => { const w = works.find((w) => w.name === name)!; return [w.zh, w.en] as const }
  const [screwZh, screwEn] = said('ScrewMan')
  assert.match(screwZh, /橫向捲軸.*螺絲.*葉子.*障礙/)
  assert.match(screwEn, /side-scrolling endless runner.*screw.*leaves.*obstacles/)
  const [zombieZh, zombieEn] = said('ZombieR')
  assert.match(zombieZh, /3D.*殭屍.*生存恐怖遊戲.*槍/)
  assert.match(zombieEn, /3D.*zombie.*survival-horror games.*gun/)
})

test('ScrewMan says it is from 2015, that an old build was found, and that the remake follows its rules with all art redrawn', () => {
  const w = works.find((w) => w.name === 'ScrewMan')!
  assert.match(w.zh, /2015 年.*找到.*舊版.*2026 年.*規則.*重做.*全部重畫/)
  assert.match(w.en, /from 2015.*found an old build.*2026.*follows its rules.*All art is redrawn/)
  assert.doesNotMatch(w.zh + w.en, /2014|找不到|遺失|lost/)
})

test('ScrewMan says that nothing of the old build is used, and its picture says it is not from 2015', () => {
  const w = works.find((w) => w.name === 'ScrewMan')!
  assert.match(w.zh, /沒有用到舊版的任何圖片、聲音、音樂或字型/)
  assert.match(w.en, /No picture, sound, music or font of the old build is used/)
  const pictures = w.images as { zh: string; en: string }[]
  assert.deepEqual(pictures.map((p) => [/不是 2015 年的畫面/.test(p.zh), /not a picture from 2015/.test(p.en)]), [[true, true]])
})

test('ScrewMan links to its source and its playable demo, and its clip says it shows the remake', () => {
  const w = works.find((w) => w.name === 'ScrewMan')!
  assert.deepEqual([w.visibility, w.repo, w.demo, w.pending], ['public', 'https://github.com/evilryo0309/ScrewMan', '/demos/screwman/', undefined])
  const clip = w.clip as { zh: string; en: string }
  assert.match(clip.zh, /重做的版本/)
  assert.match(clip.en, /the remake/)
})

test('a work being remade says its old files are being looked for and what happens if they stay lost', () => {
  for (const w of works.filter((w) => w.remaking)) {
    assert.match(w.zh, /舊檔案.*找.*重做/, w.name)
    assert.match(w.en, /old files.*build it again/, w.name)
  }
})

test('SockTuto says its first version was never saved, this one was rewritten in 2026, and it runs on your own computer', () => {
  const w = works.find((w) => w.name === 'SockTuto')!
  assert.match(w.zh, /沒有存下來.*2026 年.*重寫/)
  assert.match(w.en, /never saved.*rewrote it from scratch in 2026/)
  assert.match((w.credit as { zh: string }).zh, /課程/)
  assert.equal(w.demo, undefined)
  assert.equal(w.pending, undefined)
  assert.ok((w.images as unknown[]).length > 0)
})
