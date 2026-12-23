import { test } from 'node:test'
import assert from 'node:assert/strict'
import { plays } from '../src/core/play.ts'

test('a demo on the sister host opens in the language of the page', () => {
  assert.deepEqual(plays({ demo: '/demos/paper-boat/' }), [{ zh: '/demos/paper-boat/', en: '/demos/paper-boat/?lang=en' }])
})

test('a demo that speaks only Chinese, or stands on another host, has one address', () => {
  assert.deepEqual(plays({ demo: '/demos/paper-boat/', demoInChinese: true }), [{ zh: '/demos/paper-boat/', en: '/demos/paper-boat/' }])
  assert.deepEqual(plays({ demo: 'https://a.b/' }), [{ zh: 'https://a.b/', en: 'https://a.b/' }])
})

test('a work of several games gives each its own name and address', () => {
  assert.deepEqual(plays({ demo: [{ name: 'boat', href: '/demos/boat/' }, { name: 'kite', href: '/demos/kite/' }] }), [
    { name: 'boat', zh: '/demos/boat/', en: '/demos/boat/?lang=en' },
    { name: 'kite', zh: '/demos/kite/', en: '/demos/kite/?lang=en' },
  ])
})

test('a work with no demo has nothing to play', () => {
  assert.deepEqual(plays({}), [])
})
