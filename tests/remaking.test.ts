import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readWorks } from '../scripts/read-works.ts'

const MAY_SHOW_BEFORE_THE_REMAKE = ['ScrewMan', 'ZombieR']

const works = readWorks()

test('only ScrewMan and ZombieR are marked as being remade, and both are', () => {
  assert.deepEqual(works.filter((w) => w.remaking).map((w) => w.name).sort(), MAY_SHOW_BEFORE_THE_REMAKE)
})

test('the two works from 2014 are the oldest on the wall', () => {
  const oldest = works.toSorted((a, b) => a.date.localeCompare(b.date)).slice(0, 2)
  assert.deepEqual(oldest.map((w) => [w.name, w.date]).sort(), [['ScrewMan', '2014'], ['ZombieR', '2014']])
})

test('a work being remade shows no picture as if it were the original', () => {
  for (const w of works.filter((w) => w.remaking)) assert.equal(w.images, undefined, w.name)
})

test('each work from 2014 says what kind of game it was, in both languages', () => {
  const said = (name: string) => { const w = works.find((w) => w.name === name)!; return [w.zh, w.en] as const }
  const [screwZh, screwEn] = said('ScrewMan')
  assert.match(screwZh, /橫向捲軸.*螺絲.*金幣.*障礙/)
  assert.match(screwEn, /side-scrolling endless runner.*screw.*coins.*obstacles/)
  const [zombieZh, zombieEn] = said('ZombieR')
  assert.match(zombieZh, /3D.*殭屍.*生存恐怖遊戲.*槍/)
  assert.match(zombieEn, /3D.*zombie.*survival-horror games.*gun/)
})

test('each work from 2014 still says its old files are being looked for and what happens if they stay lost', () => {
  for (const w of works.filter((w) => w.date === '2014')) {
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
