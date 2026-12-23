import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dayNumber, momentOf, dayAtScroll, odometer, hueOf } from '../src/core/timeline.ts'

test('a date becomes a year and how far round the year it falls', () => {
  assert.deepEqual(momentOf(dayNumber('2026-01-01')), { year: 2026, turn: 0 })
  const july = momentOf(dayNumber('2025-07-02'))
  assert.equal(july.year, 2025)
  assert.equal(july.turn, 182 / 365)
  assert.equal(momentOf(dayNumber('2024-12-31')).year, 2024)
})

test('scrolling between two entries passes through the days between them', () => {
  const anchors = [
    { y: 100, day: dayNumber('2026-01-11') },
    { y: 300, day: dayNumber('2026-01-01') },
  ]
  assert.equal(dayAtScroll(anchors, 200), dayNumber('2026-01-06'))
  assert.equal(dayAtScroll(anchors, -50), dayNumber('2026-01-11'))
  assert.equal(dayAtScroll(anchors, 999), dayNumber('2026-01-01'))
})

test('the date rests on an entry while that entry is in view, and moves only in the middle of the gap', () => {
  const anchors = [
    { y: 0, day: dayNumber('2026-09-28') },
    { y: 100, day: dayNumber('2026-06-28') },
  ]
  assert.equal(dayAtScroll(anchors, 20), dayNumber('2026-09-28'))
  assert.equal(dayAtScroll(anchors, 80), dayNumber('2026-06-28'))
  assert.equal(dayAtScroll(anchors, 50), dayNumber('2026-08-13'))
})

test('the odometer rolls the tens digit only while the ones digit passes nine', () => {
  assert.deepEqual(odometer(2026), [2, 0, 2, 6])
  assert.deepEqual(odometer(2023.5), [2, 0, 2, 3.5])
  assert.deepEqual(odometer(2019.25), [2, 0, 1.25, 9.25])
})

test('colour follows the date: the newest entry is dusk amber, the oldest night blue', () => {
  const range = { first: dayNumber('2014'), last: dayNumber('2026-12-12') }
  assert.equal(hueOf(range.last, range), 72)
  assert.equal(hueOf(range.first, range), 246)
  const mid = hueOf((range.first + range.last) / 2, range)
  assert.equal(mid, 339)
})

test('a work may give only its year, and stands at the start of it', () => {
  assert.equal(dayNumber('2014'), dayNumber('2014-01-01'))
  assert.deepEqual(momentOf(dayNumber('2014')), { year: 2014, turn: 0 })
})

test('started from the oldest work, the days run forward', () => {
  const anchors = [
    { y: 100, day: dayNumber('2026-01-01') },
    { y: 300, day: dayNumber('2026-01-11') },
  ]
  assert.equal(dayAtScroll(anchors, 0), dayNumber('2026-01-01'))
  assert.equal(dayAtScroll(anchors, 200), dayNumber('2026-01-06'))
  assert.equal(dayAtScroll(anchors, 999), dayNumber('2026-01-11'))
})

test('between works of different years the date is that of the nearer work, never a year with no work', () => {
  const anchors = [
    { y: 0, day: dayNumber('2026-03-05') },
    { y: 100, day: dayNumber('2022-06-19') },
  ]
  assert.equal(dayAtScroll(anchors, 45), dayNumber('2026-03-05'))
  assert.equal(dayAtScroll(anchors, 55), dayNumber('2022-06-19'))
})
