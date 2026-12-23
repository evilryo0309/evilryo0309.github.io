import { test } from 'node:test'
import assert from 'node:assert/strict'
import { hueApart, hueBeside } from '../src/core/hue.ts'

test('two hues are as far apart as the short way round the wheel', () => {
  assert.equal(hueApart(350, 10), 20)
  assert.equal(hueApart(10, 350), 20)
  assert.equal(hueApart(0, 180), 180)
})

test('a work that picks no colour gets one that stands out from both its neighbours', () => {
  for (const beside of [[72, 200], [0, 10], [355, 5], [180, 180]]) {
    const hue = hueBeside(beside)
    for (const other of beside) assert.ok(hueApart(hue, other) >= 60, `${hue} beside ${beside}`)
  }
  assert.ok(Number.isFinite(hueBeside([])))
})
