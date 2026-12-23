import { test } from 'node:test'
import assert from 'node:assert/strict'
import { packRows } from '../src/core/layout.ts'
import { fitTitle } from '../src/core/fit.ts'

const e = (id: string, highlight = false) => ({ id, highlight })
const shape = (rows: ReturnType<typeof packRows<{ id: string; highlight: boolean }>>) =>
  rows.map((r) => `${r.kind}:${r.items.map((i) => i.id).join('+')}`)

test('highlights take a row, neighbours pair up, and a leftover stands alone, in date order', () => {
  assert.deepEqual(shape(packRows([e('a', true), e('b'), e('c'), e('d'), e('f', true), e('g')])), [
    'feature:a', 'pair:b+c', 'solo:d', 'feature:f', 'solo:g',
  ])
})

const toy = { stops: [50, 150], weights: [500, 700], advance: Object.fromEntries([...'abcdefghijklmnopqrstuvwxyz_-'].map((c) => [c, [0.5, 1.5]])) }

test('a title picks the letter width that fills the measure', () => {
  const [line] = fitTitle('abcdefghij', toy, { max: 10, min: 5 }).lines
  assert.equal(line!.text, 'abcdefghij')
  assert.ok(Math.abs(line!.wdth - 100) < 0.01)
})

test('a short title stops at the widest letters instead of growing past the cap', () => {
  const fit = fitTitle('kite', toy, { max: 10, min: 5 })
  assert.equal(fit.size, 10)
  assert.equal(fit.lines[0]!.wdth, 150)
})

test('a name on two lines is set a little smaller than a name on one, so it does not take over the page', () => {
  const one = fitTitle('abcdefgh', toy, { max: 12, min: 9 })
  const two = fitTitle('abcdefghijklmnop_qrstuvwxyzabcdef', toy, { max: 12, min: 9 })
  assert.equal(two.lines.length, 2)
  assert.equal(one.size, 12)
  assert.equal(two.size, 10)
})

test('a very long name breaks at its own word joints and loses no character', () => {
  const name = 'aaaaaaaaaaaa_bbbbbbbbbbbbbbbbbbbbb_ccccccccccccccccccc'
  const fit = fitTitle(name, toy, { max: 10, min: 7 })
  assert.ok(fit.lines.length > 1)
  assert.equal(fit.lines.map((l) => l.text).join(''), name)
  assert.ok(fit.size >= 7)
})
