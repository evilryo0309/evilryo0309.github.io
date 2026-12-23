import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pairWriting, type WritingFile } from '../src/core/writing.ts'

const zh = (over: Partial<WritingFile> = {}): WritingFile => ({ id: 'why-paper/zh', title: '為什麼用紙', summary: '一句話。', kind: 'article', work: 'paper-boat', date: '2027-02-14', ...over })
const en = (over: Partial<WritingFile> = {}): WritingFile => ({ id: 'why-paper/en', title: 'Why paper', summary: 'One line.', ...over })

test('the two language files of a piece become one page', () => {
  assert.deepEqual(pairWriting([en(), zh()], ['paper-boat']), [{
    slug: 'why-paper', href: '/articles/why-paper/', kind: 'article', work: 'paper-boat', date: '2027-02-14',
    title: { zh: '為什麼用紙', en: 'Why paper' }, summary: { zh: '一句話。', en: 'One line.' },
  }])
})

test('a case page has its own address, and the newest piece comes first', () => {
  const pieces = pairWriting([zh(), en(), zh({ id: 'case/zh', kind: 'case', date: '2027-03-01' }), en({ id: 'case/en' })], ['paper-boat'])
  assert.deepEqual(pieces.map((p) => p.href), ['/cases/case/', '/articles/why-paper/'])
})

test('a piece with a language missing is refused by name', () => {
  assert.throws(() => pairWriting([zh()], ['paper-boat']), /why-paper needs both zh\.md and en\.md/)
  assert.throws(() => pairWriting([en()], ['paper-boat']), /why-paper needs both zh\.md and en\.md/)
})

test('a piece must say what it is, when, and about which work', () => {
  assert.throws(() => pairWriting([zh({ kind: undefined }), en()], ['paper-boat']), /why-paper\/zh\.md needs kind, work and date/)
  assert.throws(() => pairWriting([zh({ work: 'gone' }), en()], ['paper-boat']), /why-paper\/zh\.md is about gone, which is not a work here/)
})
