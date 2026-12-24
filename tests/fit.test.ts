import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fitTitle, joints } from '../src/core/fit.ts'

const table = { stops: [50, 100, 150], weights: [400, 600, 700], advance: { n: [0.5, 0.75, 1] } }
const fit = (name: string, max: number, min: number) => fitTitle(name, table, { max, min })
const measure = ({ size, lines }: ReturnType<typeof fitTitle>) => lines.map((l) => l.text.length * size * (0.5 + (l.wdth - 50) / 200))

test('a name fills the measure by letter width, at the largest size allowed', () => {
  const nine = fit('n'.repeat(9), 14, 5)
  assert.equal(nine.size, 14)
  assert.equal(nine.lines.length, 1)
  assert.ok(Math.abs(measure(nine)[0]! - 100) < 0.001)
  assert.ok(nine.lines[0]!.wght > 600 && nine.lines[0]!.wght < 700)
})

test('a name too short to fill stops at the widest letters', () => {
  assert.deepEqual(fit('nn', 14, 5).lines, [{ text: 'nn', wdth: 150, wght: 700 }])
})

test('a long name takes more lines before it gets smaller than allowed, and no line is too wide', () => {
  const long = fit('nnnnnnnnnn-nnnnnnnn_nnnnnnnn', 14, 9)
  assert.ok(long.lines.length > 1)
  assert.ok(long.size >= 9)
  assert.ok(measure(long).every((w) => w <= 100.001), String(measure(long)))
  assert.equal(long.lines.map((l) => l.text).join(''), 'nnnnnnnnnn-nnnnnnnn_nnnnnnnn')
})

test('a name or an address breaks after a mark or before a capital, and nowhere else', () => {
  assert.deepEqual(joints('FSharpTechBook2017'), ['FSharp', 'Tech', 'Book2017'])
  assert.deepEqual(joints('masm-tools_a.b'), ['masm-', 'tools_', 'a.', 'b'])
  assert.deepEqual(joints('github.com/evilryo0309/SockTuto'), ['github.', 'com/', 'evilryo0309/', 'Sock', 'Tuto'])
})
