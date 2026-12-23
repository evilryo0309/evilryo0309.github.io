import { test } from 'node:test'
import assert from 'node:assert/strict'
import { gaps } from '../src/core/pending.ts'

const bare = { demo: undefined, images: [], learned: [] }
const chart = { zh: '一張圖表', en: 'A chart' }

test('a gap is printed in the words of its kind, or in the words the work gives', () => {
  assert.deepEqual(gaps({ ...bare, pending: ['article', chart] }, []), [{ zh: '一篇文章', en: 'An article' }, chart])
})

test('a gap goes away by itself when the work has what it waited for', () => {
  const pending = ['demo', 'pictures', 'learned', 'article', 'case', 'gif', chart] as const
  assert.equal(gaps({ ...bare, pending }, []).length, 7)
  assert.deepEqual(gaps({ pending, demo: 'https://a.b/', images: [{}], learned: [{}] }, ['article', 'case']).map((g) => g.en), ['A short clip of it in use', 'A chart'])
})

test('a promised clip goes away by itself when the work has one', () => {
  assert.deepEqual(gaps({ ...bare, pending: ['gif', chart], clip: {} }, []), [chart])
})
