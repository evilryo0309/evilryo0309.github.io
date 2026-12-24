import { paletteFor, toSvg, type Tone } from './scene.ts'
import { sceneFor } from './scenes/index.ts'

export type Outlines = Record<string, { width: number; path: [string, number[]][] }>
const LETTER: Record<string, string> = { moveTo: 'M', lineTo: 'L', quadraticCurveTo: 'Q', bezierCurveTo: 'C', closePath: 'Z' }

const glyphsIn = (outlines: Outlines) => (text: string, size: number) => {
  let x = 0
  let d = ''
  for (const ch of text) {
    const g = outlines[ch]
    if (!g) throw new Error(`no outline for "${ch}", add it in scripts/build-fonts.ts`)
    for (const [name, args] of g.path) d += LETTER[name]! + args.map((v, i) => ((i % 2 ? v : v + x) * size).toFixed(1)).join(' ')
    x += g.width
  }
  return { d, width: x * size }
}

/** The drawn cover of a work, standing still. */
export function posterOf(w: { date: string; coverHue: number; cover: { tone: Tone; scene?: string | undefined } }, outlines: Outlines): string {
  const scene = sceneFor(w.cover.scene, w.date)
  return toSvg(scene.draw(scene.still), paletteFor(w.coverHue, w.cover.tone), glyphsIn(outlines))
}
