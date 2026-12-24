import { test } from 'node:test'
import assert from 'node:assert/strict'
import { placeWorks } from '../src/core/wall.ts'
import { hueApart } from '../src/core/hue.ts'

const work = (slug: string, date: string, hue?: number) => ({ slug, date, cover: hue === undefined ? {} : { hue } })

test('works stand newest first, and works of one day by name', () => {
  const { works } = placeWorks([work('b', '2020-05-01'), work('old', '2014'), work('new', '2026-12-23'), work('a', '2020-05-01')])
  assert.deepEqual(works.map((w) => [w.slug, w.year]), [['new', 2026], ['a', 2020], ['b', 2020], ['old', 2014]])
})

test('the newest work is amber and the oldest is half a wheel away', () => {
  const { works } = placeWorks([work('old', '2014'), work('new', '2026-12-23')])
  assert.deepEqual(works.map((w) => w.hue), [72, 246])
})

test('a cover keeps the hue its file gives, and one without a hue stands out from both neighbours', () => {
  const { works: [first, second, third] } = placeWorks([work('c', '2026', 10), work('b', '2025'), work('a', '2024', 200)])
  assert.deepEqual([first!.coverHue, third!.coverHue], [10, 200])
  for (const beside of [10, 200]) assert.ok(hueApart(second!.coverHue, beside) >= 60)
})
