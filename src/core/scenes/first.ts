import { H, W, type Point, type Scene, type Shape } from '../scene.ts'
import { TAU, ease, frac, mix, range, swell } from '../kit.ts'

const screw: Scene = {
  seconds: 8, still: 0.1,
  draw: (t) => {
    const cx = 220
    const out: Shape[] = [{ k: 'r', x: 0, y: 196, w: W, h: H - 196, fill: 'mute' }]
    const half = 44
    const pitch = 26
    out.push({ k: 'r', x: cx - half + 10, y: 104, w: half * 2 - 20, h: H, fill: 'main' })
    range(11).forEach((i) => {
      const y = 104 + (i + frac(t * 6)) * pitch - pitch
      if (y < 100) return
      out.push({ k: 'p', close: true, pts: [[cx - half, y + 13], [cx + half, y - 3], [cx + half, y + 7], [cx - half, y + 23]], fill: 'accent' })
    })
    const wide = 104
    out.push({ k: 'p', close: true, pts: [[cx - wide, 82], [cx + wide, 82], [cx + half - 10, 122], [cx - half + 10, 122]], fill: 'main' })
    out.push({ k: 'r', x: cx - wide, y: 46, w: wide * 2, h: 30, r: 14, fill: 'main' }, { k: 'r', x: cx - wide, y: 62, w: wide * 2, h: 21, fill: 'main' })
    const slot = Math.cos(t * 6 * TAU)
    out.push({ k: 'r', x: cx - 15 + slot * 62, y: 42, w: mix(30, 18, Math.abs(slot)), h: 24, fill: 'ground' })
    return out
  },
}

const hand: Scene = {
  seconds: 9, still: 0.42,
  draw: (t) => {
    const up = ease(swell(t))
    const soil = 238
    const cx = 294
    const top = mix(soil + 6, 128, up)
    const out: Shape[] = [
      { k: 'c', x: 346, y: 78, r: 46, fill: 'mute' },
      { k: 'r', x: 62, y: 96, w: 130, h: 170, r: 64, fill: 'main' },
      { k: 'r', x: 62, y: 170, w: 130, h: 96, fill: 'main' },
      { k: 't', x: 127, y: 200, text: 'R', size: 96, align: 'center', fill: 'ground' },
    ]
    const finger = (i: number): Point => [cx - 36 + i * 24, top - [18, 34, 30, 12][i]! - 7 * Math.sin(t * TAU * 5 + i * 1.7)]
    range(4).forEach((i) => {
      const [x, y] = finger(i)
      out.push({ k: 'r', x: x - 9, y, w: 18, h: 90, r: 9, fill: 'accent' })
    })
    out.push({ k: 'r', x: cx - 46, y: top + 26, w: 94, h: 62, r: 20, fill: 'accent' }, { k: 'r', x: cx - 26, y: top + 60, w: 52, h: soil + 10 - (top + 60), fill: 'accent' })
    out.push({ k: 'p', close: true, pts: [[cx + 40, top + 60], [cx + 78, top + 14], [cx + 90, top + 26], [cx + 44, top + 84]], fill: 'accent' })
    out.push({ k: 'r', x: 0, y: soil, w: W, h: H - soil, fill: 'mute' })
    range(9).forEach((i) => out.push({ k: 'c', x: cx - 76 + i * 19, y: soil + 2 - (i % 2) * 5 * up, r: 9 + (i % 3) * 3, fill: 'mute' }))
    return out
  },
}

export const first = { screw, hand }
