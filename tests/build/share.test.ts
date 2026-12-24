import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { readWorks, readWriting } from '../../scripts/read-works.ts'

const root = fileURLToPath(new URL('../..', import.meta.url))
const dirs: string[] = []
const MOST = 100 * 1024

function draw(): Map<string, Buffer> {
  const dir = mkdtempSync(join(tmpdir(), 'share-'))
  dirs.push(dir)
  const { status, stderr } = spawnSync(process.execPath, ['scripts/build-share.ts', dir], { cwd: root, encoding: 'utf8', windowsHide: true })
  assert.equal(status, 0, stderr)
  return new Map(readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.png')).map((f) => [f.replaceAll('\\', '/'), readFileSync(join(dir, f))]))
}
after(() => dirs.forEach((dir) => rmSync(dir, { recursive: true, force: true })))

const pictures = draw()

test('every work and every write-up has its share picture, and nothing else has one', () => {
  const works = readWorks().map((w) => `share/work/${w.slug}.png`)
  const written = readWriting().filter((f) => f.kind).map((f) => `share/${f.kind === 'case' ? 'cases' : 'articles'}/${f.id.split('/')[0]}.png`)
  assert.ok(works.length && written.length)
  assert.deepEqual([...pictures.keys()].sort(), ['share.png', ...works, ...written].sort())
})

test('a share picture is 1200 by 630 and small enough to load at once', async () => {
  for (const [name, bytes] of pictures) {
    const { width, height } = await sharp(bytes).metadata()
    assert.deepEqual([width, height], [1200, 630], name)
    assert.ok(bytes.length < MOST, `${name} is ${bytes.length} bytes`)
  }
})

test('drawing the share pictures again gives the same files', () => {
  const again = draw()
  assert.deepEqual([...again.keys()], [...pictures.keys()])
  for (const [name, bytes] of pictures) assert.ok(bytes.equals(again.get(name)!), name)
})
