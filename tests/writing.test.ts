import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readWriting } from '../scripts/read-works.ts'
import { plain } from '../src/core/text.ts'
import { pairWriting, type WritingFile } from '../src/core/writing.ts'

const zh = (over: Partial<WritingFile> = {}): WritingFile => ({ id: 'why-paper/zh', title: '為什麼用紙', summary: '一句話。', kind: 'article', work: 'paper-boat', date: '2027-02-14', ...over })
const en = (over: Partial<WritingFile> = {}): WritingFile => ({ id: 'why-paper/en', title: 'Why paper', summary: 'One line.', ...over })

test('the two language files of a piece become one page', () => {
  assert.deepEqual(pairWriting([en(), zh()], ['paper-boat']), [{
    slug: 'why-paper', href: '/articles/why-paper/', kind: 'article', work: 'paper-boat', date: '2027-02-14',
    title: { zh: '為什麼用紙', en: 'Why paper' }, summary: { zh: '一句話。', en: 'One line.' }, found: { zh: '一句話。', en: 'One line.' },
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

test('a piece says in one line what was found, and without that line its summary stands there', () => {
  const [piece] = pairWriting([zh({ found: '紙會濕。' }), en({ found: 'Paper gets wet.' })], ['paper-boat'])
  assert.deepEqual(piece!.found, { zh: '紙會濕。', en: 'Paper gets wet.' })
  assert.throws(() => pairWriting([zh({ found: '紙會濕。' }), en()], ['paper-boat']), /why-paper needs found in both languages, or in neither/)
})

test('pieces of the same day always stand in the same order', () => {
  const two = [zh({ id: 'b/zh' }), en({ id: 'b/en' }), zh({ id: 'a/zh' }), en({ id: 'a/en' })]
  assert.deepEqual(pairWriting(two, ['paper-boat']).map((p) => p.slug), ['a', 'b'])
})

test('the line that says what was found is taken from the text of its own piece', () => {
  const lines = readWriting().filter((f) => f.found)
  assert.ok(lines.length)
  const said = (line: string) => line.replace(/[。.]$/, '')
  assert.deepEqual(lines.filter((f) => ![f.summary, plain(f.text)].some((text) => text.includes(said(f.found!)))).map((f) => f.id), [])
})
