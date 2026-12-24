/** Test Exclusion: drawing; tests/build/share.test.ts checks which pictures there are, their size and that they repeat. */
import { mkdirSync, readFileSync, rmSync } from 'node:fs'
import { dirname, join } from 'node:path'
import sharp from 'sharp'
import { inHex } from '../src/core/color.ts'
import { fitTitle } from '../src/core/fit.ts'
import { COVER_HOLDS, screensIn } from '../src/core/frame.ts'
import { TAU, range } from '../src/core/kit.ts'
import { posterOf } from '../src/core/poster.ts'
import { paletteFor, type Tone } from '../src/core/scene.ts'
import { sharePicture } from '../src/core/share.ts'
import { clauses } from '../src/core/text.ts'
import { dayNumber, momentOf } from '../src/core/timeline.ts'
import { placeWorks, type Placed } from '../src/core/wall.ts'
import { pairWriting, type Piece } from '../src/core/writing.ts'
import { anybodyAt, faceOf, ming as mingFont, type Face } from './fonts.ts'
import { readWorks, readWriting } from './read-works.ts'

type Work = Placed<{ slug: string; name: string; date: string; cover: { tone: Tone; hue?: number; scene?: string }; images: { file: string }[] }>

const root = join(import.meta.dirname, '..')
const out = process.argv[2] ?? join(root, 'public')
const generated = (name: string) => JSON.parse(readFileSync(join(root, 'src/generated', name), 'utf8'))
const [widths, outlines] = [generated('widths.json'), generated('outlines.json')]

const { works } = placeWorks(readWorks().map((w) => ({ images: [], ...w, cover: { tone: 'dark', ...w['cover'] as object } }) as unknown as Work))
const pieces = pairWriting(readWriting(), works.map((w) => w.slug))

const [WIDTH, HEIGHT, EDGE] = [1200, 630, 74]
const LINE = WIDTH - EDGE * 2
const LEADING = 1.24
const INK = 'oklch(0.965 0.012 85)'
const coloursOf = (hue: number) => ({
  night: `oklch(0.155 0.026 ${hue})`, line: `oklch(0.36 0.05 ${hue})`, tint: `oklch(0.8 0.125 ${hue})`,
  shade: `oklch(0.235 0.045 ${hue})`, dark: `oklch(0.17 0.04 ${hue})`,
})

const ming = faceOf(mingFont)
const digits = await anybodyAt('0123456789', 75, 800)
const latin = await anybodyAt(Object.keys(widths.advance).join('') + '’“”', 100, 700)

const long = (face: Face, text: string, size: number) => (face.layout(text).advanceWidth * size) / face.unitsPerEm

/** Text as outlines, so the picture does not depend on the fonts of the machine that builds it. */
function write(face: Face, text: string, x: number, y: number, size: number, fill: string, middle = false): string {
  const k = size / face.unitsPerEm
  let at = middle ? x - long(face, text, size) / 2 : x
  return face.layout(text).glyphs.map((g) => {
    const d = `<path fill="${fill}" transform="translate(${at.toFixed(1)} ${y}) scale(${k.toFixed(5)} ${(-k).toFixed(5)})" d="${g.path.toSVG()}"/>`
    at += g.advanceWidth * k
    return d
  }).join('')
}

function dial(date: string, hue: number, cx: number, cy: number, r: number): string {
  const { year, turn } = momentOf(dayNumber(date))
  const { line, tint, shade, dark } = coloursOf(hue)
  const numerals = (fill: string) => write(digits, String(year), cx, cy + r * 0.33, r * 0.93, fill, true)
  const rim = `<circle cx="${cx}" cy="${cy}" r="${r * 1.06}" fill="none" stroke="${line}" stroke-width="2"/>`
  const disc = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${shade}"/>${numerals(INK)}`
  if (date.length === 4) return disc + rim
  const end = turn * TAU - TAU / 4
  const tip = (k: number) => `${(cx + Math.cos(end) * r * k).toFixed(1)} ${(cy + Math.sin(end) * r * k).toFixed(1)}`
  return `<clipPath id="lit"><path d="M${cx} ${cy}L${cx} ${cy - r}A${r} ${r} 0 ${turn > 0.5 ? 1 : 0} 1 ${tip(1)}Z"/></clipPath>${disc}
<g clip-path="url(#lit)"><circle cx="${cx}" cy="${cy}" r="${r}" fill="${tint}"/>${numerals(dark)}</g>
${rim}<path d="M${cx} ${cy}L${tip(1.15)}" stroke="${INK}" stroke-width="4"/>`
}

async function cover(w: Work, x: number, y: number, width: number): Promise<string> {
  const height = Math.round((width * 8) / 11)
  const frame = `<clipPath id="cover"><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="8"/></clipPath>`
  if (!w.images.length) {
    const poster = posterOf(w, outlines).replace('<svg ', `<svg x="${x}" y="${y}" width="${width}" height="${height}" `)
    return `${frame}<g clip-path="url(#cover)">${poster}</g>`
  }
  const files = w.images.slice(0, COVER_HOLDS).map((i) => join(root, 'src/content/works', i.file))
  const ratios = await Promise.all(files.map(async (f) => { const m = await sharp(f).metadata(); return m.width / m.height }))
  const fit = screensIn(ratios)
  const tall = Math.round((height * fit.height) / 100)
  const gap = (height * fit.gap) / 100
  const wide = ratios.map((r) => Math.round(tall * r))
  let at = x + (width - wide.reduce((sum, v) => sum + v, 0) - gap * (wide.length - 1)) / 2
  const top = y + (height - tall) / 2
  const screens = await Promise.all(files.map(async (f, i) => {
    const left = at
    at += wide[i]! + gap
    const box = `x="${left.toFixed(1)}" y="${top}" width="${wide[i]}" height="${tall}"`
    const data = (await sharp(f).resize(wide[i], tall, { fit: 'fill' }).png().toBuffer()).toString('base64')
    return `<clipPath id="s${i}"><rect ${box} rx="8"/></clipPath><image ${box} clip-path="url(#s${i})" href="data:image/png;base64,${data}"/>`
  }))
  return `${frame}<g clip-path="url(#cover)"><rect x="${x}" y="${y}" width="${width}" height="${height}" fill="${paletteFor(w.coverHue, w.cover.tone).ground}"/>${screens.join('')}</g>`
}

async function save(page: string, hue: number, horizon: number, drawing: string) {
  const { night, line } = coloursOf(hue)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}"><rect width="${WIDTH}" height="${HEIGHT}" fill="${night}"/><rect y="${horizon}" width="${WIDTH}" height="1" fill="${line}"/>${drawing}</svg>`
  const file = join(out, page)
  mkdirSync(dirname(file), { recursive: true })
  await sharp(Buffer.from(inHex(svg))).png({ palette: true, effort: 10 }).toFile(file)
}

async function general() {
  const [newest, oldest] = [works[0]!, works.at(-1)!]
  const { tint } = coloursOf(newest.hue)
  const wide = await anybodyAt('Ian Ho', 104, 800)
  await save('share.png', newest.hue, 315, `${dial(newest.date, newest.hue, 918, 315, 208)}
${write(wide, 'Ian Ho', EDGE, 262, 150, INK)}${write(ming, '的作品展', EDGE, 390, 124, tint)}
${write(ming, `side project，${oldest.year} 年到現在`, 78, 466, 30, INK)}${write(ming, `A gallery of side projects since ${oldest.year}`, 78, 516, 30, INK)}`)
}

/** The name on one line, as wide as the picture when it is long. The title font has no Chinese. */
async function nameOf(name: string, y: number, most: number, fill: string): Promise<string> {
  if ([...name].some((c) => !(c in widths.advance))) return write(ming, name, EDGE, y, Math.min(most, LINE / long(ming, name, 1)), fill)
  const { size, lines: [line] } = fitTitle(name, widths, { max: (most / LINE) * 100, min: 0 })
  return write(await anybodyAt(name, line!.wdth, line!.wght), name, EDGE, y, (size * LINE) / 100, fill)
}

async function work(w: Work) {
  await save(sharePicture(`/work/${w.slug}/`), w.hue, 244, `${dial(w.date, w.hue, 288, 244, 172)}${await cover(w, 588, 48, 538)}${await nameOf(w.name, 574, 116, INK)}`)
}

function inLines(parts: string[], face: Face, size: number, room: number): string[] {
  const lines: string[] = []
  for (const part of parts) {
    const longer = (lines.at(-1) ?? '') + part
    if (lines.length && long(face, longer.trimEnd(), size) <= room) lines[lines.length - 1] = longer
    else lines.push(part)
  }
  return lines.map((l) => l.trimEnd())
}

function block(parts: string[], face: Face, most: number, tall: number) {
  for (let size = most; ; size -= 2) {
    const lines = inLines(parts, face, size, LINE)
    const height = lines.length * size * LEADING
    if (size > 20 && (height > tall || lines.some((l) => long(face, l, size) > LINE))) continue
    // The narrowest room that needs no more lines leaves no single word on the last one.
    const rooms = range(LINE / 10).map((i) => i * 10)
    const even = rooms.map((room) => inLines(parts, face, size, room)).find((l) => l.length === lines.length)
    return { size, lines: even ?? lines, height }
  }
}

async function piece(p: Piece) {
  const w = works.find((one) => one.slug === p.work)!
  const { tint } = coloursOf(w.hue)
  const chinese = block(clauses(p.title.zh), ming, 128, 212)
  const english = block(p.title.en.split(/(?<= )/), latin, 46, 120)
  const from = HEIGHT - 44 - english.height
  const title = [
    ...chinese.lines.map((l, i) => write(ming, l, EDGE, from - 30 - (chinese.lines.length - 1 - i) * chinese.size * LEADING, chinese.size, INK)),
    ...english.lines.map((l, i) => write(latin, l, EDGE, from + (i + 0.8) * english.size * LEADING, english.size, tint)),
  ].join('')
  await save(sharePicture(p.href), w.hue, 142, `${dial(p.date, w.hue, 168, 142, 88)}${write(latin, w.name, 288, 124, 52, tint)}${await cover(w, 852, 42, 274)}${title}`)
}

rmSync(join(out, 'share'), { recursive: true, force: true })
await general()
for (const w of works) await work(w)
for (const p of pieces) await piece(p)
console.log(`share.png and ${works.length + pieces.length} pictures in share/`)
