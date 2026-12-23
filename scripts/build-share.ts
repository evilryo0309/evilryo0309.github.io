/** Test Exclusion: draws one fixed picture; the build fails if it cannot. */
import { join } from 'node:path'
import sharp from 'sharp'
import { TAU } from '../src/core/kit.ts'
import { momentOf, dayNumber } from '../src/core/timeline.ts'
import { anybodyAt, faceOf, ming as mingFont, type Face } from './fonts.ts'
import { readWorks } from './read-works.ts'

const dates = readWorks().map((w) => w.date).sort()
const { year, turn } = momentOf(dayNumber(dates.at(-1)!))

const ming = faceOf(mingFont)
const wide = await anybodyAt('Ian Ho', 104, 800)
const narrow = await anybodyAt('0123456789', 75, 800)

/** Text as outlines, so the picture does not depend on the fonts of the machine that builds it. */
function write(face: Face, text: string, x: number, y: number, size: number, fill: string, middle = false): string {
  const k = size / face.unitsPerEm
  const run = face.layout(text)
  let at = middle ? x - (run.advanceWidth * k) / 2 : x
  return run.glyphs.map((g) => {
    const d = `<path fill="${fill}" transform="translate(${at.toFixed(1)} ${y}) scale(${k.toFixed(5)} ${(-k).toFixed(5)})" d="${g.path.toSVG()}"/>`
    at += g.advanceWidth * k
    return d
  }).join('')
}

// The site's own colours as sRGB, because the SVG renderer does not read OKLCH.
const [night, shade, tint, line, ink, dark] = ['#140c05', '#2b1b0b', '#eaae4f', '#4b3721', '#f9f4ea', '#1c0f02']
const [cx, cy, r] = [918, 315, 208]
const end = turn * TAU - TAU / 4
const tip = (k: number) => `${(cx + Math.cos(end) * r * k).toFixed(1)} ${(cy + Math.sin(end) * r * k).toFixed(1)}`
const pie = `M${cx} ${cy}L${cx} ${cy - r}A${r} ${r} 0 ${turn > 0.5 ? 1 : 0} 1 ${tip(1)}Z`

const picture = (words: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">
<defs><clipPath id="lit"><path d="${pie}"/></clipPath></defs>
<rect width="1200" height="630" fill="${night}"/><rect y="${cy}" width="1200" height="1" fill="${line}"/>
<circle cx="${cx}" cy="${cy}" r="${r}" fill="${shade}"/>${write(narrow, String(year), cx, cy + r * 0.33, r * 0.93, ink!, true)}
<g clip-path="url(#lit)"><circle cx="${cx}" cy="${cy}" r="${r}" fill="${tint}"/>${write(narrow, String(year), cx, cy + r * 0.33, r * 0.93, dark!, true)}</g>
<circle cx="${cx}" cy="${cy}" r="${r * 1.06}" fill="none" stroke="${line}" stroke-width="2"/><path d="M${cx} ${cy}L${tip(1.15)}" stroke="${ink}" stroke-width="4"/>
${write(wide, 'Ian Ho', 74, 262, 150, ink!)}${words}
</svg>`

const since = dates[0]!.slice(0, 4)
const shares = {
  'share.png': write(ming, '的作品展', 74, 410, 124, tint!) + write(ming, `side project，${since} 年到現在`, 78, 500, 30, ink!),
  'share-en.png': write(ming, 'A gallery', 74, 410, 124, tint!) + write(ming, `Side projects since ${since}`, 78, 500, 30, ink!),
}
for (const [file, words] of Object.entries(shares)) {
  await sharp(Buffer.from(picture(words))).png({ palette: true }).toFile(join(import.meta.dirname, '../public', file))
  console.log(file)
}
