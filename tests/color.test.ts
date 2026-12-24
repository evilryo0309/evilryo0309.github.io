import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inHex } from '../src/core/color.ts'

test('a colour from the style sheet reads the same in a picture, where only sRGB is known', () => {
  assert.equal(inHex('fill="oklch(0.62796 0.25768 29.234)"'), 'fill="#ff0000"')
  assert.equal(inHex('oklch(0.86644 0.29483 142.495) oklch(0.45201 0.31321 264.052)'), '#00ff00 #0000ff')
  assert.equal(inHex('oklch(1 0 0) oklch(0 0 0) #140c05'), '#ffffff #000000 #140c05')
})

test('a colour brighter than sRGB can show stays inside it', () => {
  assert.match(inHex('oklch(0.9 0.4 142)'), /^#[0-9a-f]{6}$/)
})
