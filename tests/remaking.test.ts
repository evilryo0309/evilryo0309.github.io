import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readWorks } from '../scripts/read-works.ts'

const MAY_SHOW_BEFORE_THE_REMAKE = ['ScrewMan', 'SockTuto', 'ZombieR']

const works = readWorks()

test('only ScrewMan, SockTuto and ZombieR are marked as being remade, and all three are', () => {
  assert.deepEqual(works.filter((w) => w.remaking).map((w) => w.name).sort(), MAY_SHOW_BEFORE_THE_REMAKE)
})

test('the two works from 2014 are the oldest on the wall', () => {
  const oldest = works.toSorted((a, b) => a.date.localeCompare(b.date)).slice(0, 2)
  assert.deepEqual(oldest.map((w) => [w.name, w.date]).sort(), [['ScrewMan', '2014'], ['ZombieR', '2014']])
})

test('a work being remade shows no picture as if it were the original', () => {
  for (const w of works.filter((w) => w.remaking)) assert.equal(w.images, undefined, w.name)
})
