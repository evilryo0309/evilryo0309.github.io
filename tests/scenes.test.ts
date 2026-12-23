import { test } from 'node:test'
import assert from 'node:assert/strict'
import { sceneFor, scenes } from '../src/core/scenes/index.ts'
import { paletteFor, toSvg, type Shape } from '../src/core/scene.ts'

const numbers = (shapes: Shape[]) => JSON.stringify(shapes).match(/null|NaN/)

const all = { ...scenes, 'a full date': sceneFor(undefined, '2026-07-02'), 'a year': sceneFor(undefined, '2014') }
for (const [id, scene] of Object.entries(all)) {
  test(`${id}: draws at every moment, the same way each time`, () => {
    for (let i = 0; i <= 40; i++) {
      const t = i / 40.0001
      const shapes = scene.draw(t)
      assert.ok(shapes.length > 0, `empty at ${t}`)
      assert.equal(numbers(shapes), null, `not a number at ${t}`)
      assert.deepEqual(scene.draw(t), shapes)
    }
    assert.ok(scene.still >= 0 && scene.still < 1)
    assert.ok(scene.seconds >= 4, 'slow enough to be calm')
  })
}

test('a poster is a complete svg in the given colours', () => {
  const svg = toSvg([{ k: 'c', x: 10, y: 20, r: 5, fill: 'main' }], { ground: '#000', main: '#fa0', accent: '#fff', mute: '#333' })
  assert.match(svg, /^<svg [^>]*viewBox="0 0 440 320"/)
  assert.match(svg, /<circle cx="10" cy="20" r="5" fill="#fa0"\/>/)
})

test('a work that names no scene gets a cover of its own date', () => {
  const texts = (date: string) => sceneFor(undefined, date).draw(0.6).flatMap((s) => (s.k === 't' ? [s.text] : []))
  assert.deepEqual(texts('2026-12-03'), ['12', '03'])
  assert.deepEqual(texts('2014'), ['20', '14'])
  assert.equal(sceneFor('hearts', '2014'), scenes.hearts)
})

test('the three tones of one hue never share a ground', () => {
  const grounds = (['dark', 'tint', 'paper'] as const).map((tone) => paletteFor(150, tone).ground)
  assert.equal(new Set(grounds).size, 3)
})
