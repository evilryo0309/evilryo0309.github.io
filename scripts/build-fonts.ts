/** Test Exclusion: file and font I/O. */
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import subsetFont from 'subset-font'
import { anybody, anybodyAt, ming, sans } from './fonts.ts'

const root = join(import.meta.dirname, '..')
const out = join(root, 'public/fonts')
const generated = join(root, 'src/generated')
mkdirSync(out, { recursive: true })
mkdirSync(generated, { recursive: true })

const readAll = (dir: string, kind: RegExp) => readdirSync(join(root, dir), { recursive: true, encoding: 'utf8' })
  .filter((file) => kind.test(file))
  .map((file) => readFileSync(join(root, dir, file), 'utf8'))
  .join('\n')
const letters = (text: string) => [...new Set(text)].filter((c) => c >= ' ').join('')

const ascii = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('')
const display = readAll('src/pages', /\.astro$/) + (readAll('src/content/writing', /\.md$/).match(/^(title:|#+ ).*$/gm) ?? []).join('')
const reading = readAll('src', /\.(astro|yaml|ts|md)$/) + '，。、；：？！「」『』（）—…·'

for (const [name, font, text] of [['serif-tc', ming, display + ascii], ['sans-tc', sans, reading + ascii], ['anybody', anybody, ascii + '·—–’“”…']] as const) {
  const cut = await subsetFont(font, letters(text), { targetFormat: 'woff2' })
  writeFileSync(join(out, `${name}.woff2`), cut)
  console.log(name, `${Math.round(cut.length / 1024)} KB`)
}

const stops = [50, 75, 100, 125, 150]
const weights = [470, 580, 680, 720, 740]
const faces = await Promise.all(stops.map((wdth, i) => anybodyAt(ascii, wdth, weights[i]!)))
const advance = Object.fromEntries([...ascii].map((c) => [c, faces.map((face) => Number((face.layout(c).glyphs[0]!.advanceWidth / face.unitsPerEm).toFixed(4)))]))
writeFileSync(join(generated, 'widths.json'), JSON.stringify({ stops, weights, advance }))

const poster = await anybodyAt(ascii, 100, 800)
const em = poster.unitsPerEm
const outlines = Object.fromEntries([...'0123456789.ABCDR'].map((c) => {
  const g = poster.layout(c).glyphs[0]!
  return [c, { width: g.advanceWidth / em, path: g.path.commands.map((k) => [k.command, k.args.map((a) => Number((a / em).toFixed(4)))]) }]
}))
writeFileSync(join(generated, 'outlines.json'), JSON.stringify(outlines))
