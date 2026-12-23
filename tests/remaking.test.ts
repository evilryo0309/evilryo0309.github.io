import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readWorks } from '../scripts/read-works.ts'

const MAY_SHOW_BEFORE_THE_REMAKE = ['ScrewMan', 'SockTuto']

const works = readWorks()

test('only ScrewMan and SockTuto are marked as being remade, and both are', () => {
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

test('ZombieR says it was made around 2014, its files are lost, and it was remade from memory in 2026', () => {
  const w = works.find((w) => w.name === 'ZombieR')!
  assert.match(w.zh, /2014 年左右.*檔案已經遺失.*2026 年憑記憶重做/)
  assert.match(w.en, /made around 2014.*files are lost.*remade it from memory in 2026/)
  assert.doesNotMatch(w.zh + w.en, /ScrewMan/)
})

test('ZombieR says it was remade for the love of it', () => {
  const w = works.find((w) => w.name === 'ZombieR')!
  assert.match(w.zh, /檔案已經遺失。因為還是喜歡，2026 年憑記憶重做/)
  assert.match(w.en, /remade it from memory in 2026.*, for the love of it\./)
})

test('a work from 2014 that is being remade says its old files are being looked for and what happens if they stay lost', () => {
  for (const w of works.filter((w) => w.date === '2014' && w.remaking)) {
    assert.match(w.zh, /舊檔案.*找.*重做/, w.name)
    assert.match(w.en, /old files.*build it again/, w.name)
  }
})
