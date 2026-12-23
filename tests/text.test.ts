import { test } from 'node:test'
import assert from 'node:assert/strict'
import { inline, plain } from '../src/core/text.ts'
import { approach } from '../src/core/timeline.ts'

test('project text keeps its code marks and links, and nothing else becomes html', () => {
  assert.equal(inline('在 `playground` 分支'), '在 <code>playground</code> 分支')
  assert.equal(inline('[網站](https://a.b/)還開著'), '<a href="https://a.b/">網站</a>還開著')
  assert.equal(inline('<b>&'), '&lt;b&gt;&amp;')
})

test('where no markup fits, the text stays and its marks go', () => {
  assert.equal(plain('在 `playground` 分支，[網站](https://a.b/)還開著'), '在 playground 分支，網站還開著')
})

test('the disc never sweeps faster than its limit, so quick scrolling cannot make it flash', () => {
  assert.equal(approach(0, 1, 0.1, { halfLife: 0.001, maxRate: 2 }), 0.2)
  assert.equal(approach(1, 0, 0.1, { halfLife: 0.001, maxRate: 2 }), 0.8)
})

test('the disc settles exactly on its target', () => {
  assert.equal(approach(0.99999, 1, 0.016, { halfLife: 0.05, maxRate: 2 }), 1)
  assert.equal(approach(0, 1, 0.1, { halfLife: 0.1, maxRate: 99 }), 0.5)
})
