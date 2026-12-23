import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readWorks } from '../scripts/read-works.ts'

const works = readWorks()

for (const slug of ['kinder-track', 'ledgerly', 'nonnai']) {
  test(`${slug}: links to its demo and says the data is made up and no server is behind it`, () => {
    const w = works.find((w) => w.slug === slug)!
    assert.deepEqual([w.demo, w.pending], [`/demos/${slug}/`, undefined])
    const note = w.demoNote as { zh: string; en: string }
    assert.match(note.zh, /虛構.*沒有.*(後端|伺服器)/)
    assert.match(note.en, /made up.*no (real )?(backend|server)/i)
  })
}
