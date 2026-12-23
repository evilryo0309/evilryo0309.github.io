import { test } from 'node:test'
import assert from 'node:assert/strict'
import { AGREED, AGREED_ON, isAgreed } from '../src/core/agreed.ts'

test('every agreed work may be shown', () => {
  for (const name of AGREED) assert.equal(isAgreed(name, '2014'), true, name)
})

test('any other work from the time of the agreement or before it is refused', () => {
  assert.equal(isAgreed('laser-defender', '2018-02-11'), false)
  assert.equal(isAgreed('text101', AGREED_ON), false)
  assert.equal(isAgreed('text101', '2017'), false)
  assert.equal(isAgreed('text101', '2026'), false)
})

test('a work made after the agreement is new and needs no line on the list', () => {
  assert.equal(isAgreed('paper-boat', '2026-12-24'), true)
  assert.equal(isAgreed('paper-boat', '2027'), true)
})
