import type { APIRoute, GetStaticPaths } from 'astro'
import { paletteFor, toSvg } from '../../core/scene.ts'
import { sceneFor } from '../../core/scenes/index.ts'
import outlines from '../../generated/outlines.json'
import { loadWorks, type Work } from '../../works.ts'

export const getStaticPaths = (async () => {
  const { works } = await loadWorks()
  return works.filter((w) => !w.images.length).map((w) => ({ params: { slug: w.slug }, props: { w } }))
}) satisfies GetStaticPaths

type Outline = { width: number; path: [string, number[]][] }
const LETTER: Record<string, string> = { moveTo: 'M', lineTo: 'L', quadraticCurveTo: 'Q', bezierCurveTo: 'C', closePath: 'Z' }

function glyphs(text: string, size: number) {
  let x = 0
  let d = ''
  for (const ch of text) {
    const g = (outlines as unknown as Record<string, Outline>)[ch]
    if (!g) throw new Error(`no outline for "${ch}", add it in scripts/build-fonts.ts`)
    for (const [name, args] of g.path) d += LETTER[name]! + args.map((v, i) => ((i % 2 ? v : v + x) * size).toFixed(1)).join(' ')
    x += g.width
  }
  return { d, width: x * size }
}

export const GET: APIRoute<{ w: Work }> = ({ props: { w } }) => {
  const scene = sceneFor(w.cover.scene, w.date)
  return new Response(toSvg(scene.draw(scene.still), paletteFor(w.coverHue, w.cover.tone), glyphs), { headers: { 'Content-Type': 'image/svg+xml' } })
}
