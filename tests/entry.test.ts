import { test } from 'node:test'
import assert from 'node:assert/strict'
import { entryProblems, type Entry } from '../src/core/entry.ts'

const work = (over: Partial<Entry> = {}): Entry => ({
  name: 'paper-boat', date: '2027-02-14', visibility: 'public', repo: 'https://github.com/evilryo0309/paper-boat', zh: '一艘紙船。', en: 'A paper boat.', ...over,
})

test('a public work with its repo link is fine, and so is a private one without', () => {
  assert.deepEqual(entryProblems(work()), [])
  assert.deepEqual(entryProblems(work({ visibility: 'private', repo: undefined })), [])
  assert.deepEqual(entryProblems(work({ visibility: 'unpublished', repo: undefined })), [])
})

test('a private work with a repo link is refused', () => {
  assert.deepEqual(entryProblems(work({ visibility: 'private' })), ['paper-boat is private, so it must not link to a repo'])
})

test('a private work cannot slip a GitHub link in anywhere else', () => {
  const closed = { visibility: 'private', repo: undefined } as const
  const refused = ['paper-boat is private, so it must not link to a repo']
  assert.deepEqual(entryProblems(work({ ...closed, site: 'https://github.com/someone/paper-boat' })), refused)
  assert.deepEqual(entryProblems(work({ ...closed, zh: '[程式](https://GitHub.com/someone/paper-boat)' })), refused)
  assert.deepEqual(entryProblems(work({ ...closed, credit: { zh: '無', en: 'See github.com/someone/paper-boat' } })), refused)
})

test('a private work may link to its own live site', () => {
  assert.deepEqual(entryProblems(work({ visibility: 'private', repo: undefined, site: 'https://example.com' })), [])
})

test('a public work without a repo link is refused', () => {
  assert.deepEqual(entryProblems(work({ repo: undefined })), ['paper-boat is public, so it needs its repo link'])
})

test('a work that is not on the agreed list is refused', () => {
  const refused = (name: string) => [`${name} is not on the list of agreed works (src/core/agreed.ts)`]
  assert.deepEqual(entryProblems(work({ name: 'laser-defender', date: '2018-02-11' })), refused('laser-defender'))
  assert.deepEqual(entryProblems(work({ date: '2026-12-23' })), refused('paper-boat'))
  assert.deepEqual(entryProblems(work({ name: 'tdd-practice', date: '2017-09-05' })), [])
})
