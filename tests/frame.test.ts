import { test } from 'node:test'
import assert from 'node:assert/strict'
import { screensIn, wakeAt } from '../src/core/frame.ts'

const COVER = 11 / 8
const sets = { 'one wide window': [1280 / 780], 'one phone': [0.49], 'three phones': [0.49, 0.49, 0.49], 'a tablet and a phone': [900 / 978, 900 / 1439], 'three windows': [1.6, 1.6, 1.6] }

for (const [name, ratios] of Object.entries(sets)) {
  test(`${name}: every picture is whole inside the cover, and they do not overlap`, () => {
    const { height, gap } = screensIn(ratios)
    const across = ratios.reduce((sum, r) => sum + r * height, 0) + gap * (ratios.length - 1)
    assert.ok(height <= 84, `${height}% of the cover's height leaves no margin`)
    assert.ok(across <= 92 * COVER + 0.001, `${across} is wider than the cover`)
    assert.ok(ratios.length === 1 || gap > 0)
    assert.ok(height > 20, 'too small to see')
  })
}

test('a cover wakes once its pictures show by more than they drift', () => {
  for (const [height, shown] of [[78, 0.1412], [50, 0.27], [20, 0.408]] as const) {
    assert.ok(Math.abs(wakeAt(height) - shown) < 1e-9, `pictures ${height}% of the cover high: ${wakeAt(height)}`)
  }
})
