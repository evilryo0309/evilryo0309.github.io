import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { parse } from 'yaml'
import { SHOTS } from '../scripts/shaders/shots.ts'

const src = join(import.meta.dirname, '../src')
const chapters: { id: string; shaders: { name: string }[] }[] = parse(readFileSync(join(src, 'content/shaders.yaml'), 'utf8'))
const tiles = chapters.flatMap((chapter) => chapter.shaders.map((shader) => `${chapter.id}/${shader.name}`))
const pictures = readdirSync(join(src, 'assets/shaders'), { recursive: true, encoding: 'utf8' }).map((file) => file.replaceAll('\\', '/'))
const having = (type: string) => pictures.filter((file) => file.endsWith(type)).map((file) => file.slice(0, -type.length)).sort()

test('the gallery has one tile for each of the 49 shaders that shoot.ts finds in the repo', () => {
  assert.equal(tiles.length, 49)
  assert.deepEqual(tiles.toSorted(), Object.keys(SHOTS).sort())
})

test('each shader has its still, and a clip only when its shot moves', () => {
  assert.deepEqual(having('.webp'), tiles.toSorted())
  assert.deepEqual(having('.mp4'), tiles.filter((id) => SHOTS[id]?.loop).sort())
})
