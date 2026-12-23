import type { Point, Scene, Shape } from '../scene.ts'
import { TAU, frac, mix, move, range, scatter, seg } from '../kit.ts'

const rollback: Scene = {
  seconds: 10, still: 0.5,
  draw: (t) => {
    const plate = (cy: number, fill: 'main' | 'mute' | 'accent', o = 1): Shape[] => {
      const cx = 220
      const w = 150
      const d = 62
      const h = 20
      const top: Point[] = [[cx, cy - d], [cx + w, cy], [cx, cy + d], [cx - w, cy]]
      return [
        { k: 'p', close: true, pts: [[cx - w, cy], [cx, cy + d], [cx + w, cy], [cx + w, cy + h], [cx, cy + d + h], [cx - w, cy + h]], fill: 'ground', stroke: fill, sw: 4, o },
        { k: 'p', close: true, pts: top, fill, stroke: 'ground', sw: 4, o },
      ]
    }
    const out: Shape[] = []
    const reset = move(t, 0.93, 1)
    range(4).forEach((i) => {
      const k = i === 0 ? 1 : move(t, 0.02 + i * 0.09, 0.12 + i * 0.09)
      const leave = i === 0 ? 0 : reset
      if (k > 0) out.push(...plate(mix(-90, 232 - i * 34, k) - leave * 40, i % 2 ? 'main' : 'mute', 1 - leave))
    })
    const drop = move(t, 0.42, 0.52)
    const lift = move(t, 0.66, 0.8)
    if (drop > 0 && lift < 1) out.push(...plate(mix(-90, 96, drop) + (drop === 1 && lift === 0 ? Math.sin(t * 300) * 2.5 : 0) - lift * 200, 'accent'))
    return out
  },
}

const map: Scene = {
  seconds: 11, still: 0.6,
  draw: (t) => {
    const near = move(t, 0.18, 0.42) * (1 - move(t, 0.82, 0.98))
    const zoom = mix(1, 1.16, near)
    const eye: Point = [mix(220, 222, near), mix(160, 182, near)]
    const at = ([x, y]: Point): Point => [220 + (x - eye[0]) * zoom, 160 + (y - eye[1]) * zoom]
    const box = (x: number, y: number, w: number, h: number, look: Partial<Shape>): Shape => {
      const [px, py] = at([x, y])
      return { k: 'r', x: px, y: py, w: w * zoom, h: h * zoom, r: 4 * zoom, ...look } as Shape
    }
    const systems = [[22, 26, 158, 112], [262, 20, 156, 124], [30, 190, 140, 108], [270, 196, 148, 102]] as const
    const line = (a: Point, b: Point, look: Partial<Shape>): Shape => ({ k: 'p', pts: [at(a), at(b)], sw: 5 * zoom, ...look } as Shape)
    const out: Shape[] = [
      line([180, 80], [262, 80], { stroke: 'main' }),
      line([100, 138], [100, 190], { stroke: 'main' }),
      line([344, 144], [344, 196], { stroke: 'main' }),
    ]
    systems.forEach(([x, y, w, h], s) => {
      out.push(box(x, y, w, h, { fill: 'mute' }))
      const cols = 5
      const rows = 3
      range(cols * rows).forEach((i) => {
        const cw = (w - 20) / cols
        const ch = (h - 20) / rows
        const tall = 0.45 + scatter(i, s) * 0.5
        const lit = frac(t * 3 + scatter(i, s + 9)) < 0.12
        out.push(box(x + 10 + (i % cols) * cw + 2, y + 10 + Math.floor(i / cols) * ch + ch * (1 - tall), cw - 5, ch * tall - 4, { fill: 'main', o: lit ? 1 : 0.62 }))
      })
    })
    const reach = move(t, 0.4, 0.54) * (1 - move(t, 0.72, 0.8))
    const hit = move(t, 0.52, 0.57) * (1 - move(t, 0.74, 0.8))
    range(4).forEach((i) => out.push(line([182 + i * 24, 246], [194 + i * 24, 246], { stroke: 'main', o: 0.45 })))
    if (reach > 0) out.push(line([170, 246], [mix(170, 220, reach), 246], { stroke: 'accent', sw: 7 * zoom }))
    const [x, y] = at([220, 246])
    const size = 15 + 9 * hit
    out.push({ k: 'c', x, y, r: size * zoom, fill: hit > 0 ? 'accent' : 'mute' })
    range(2).forEach((i) => {
      const arm = size * 0.42 * (i ? 1 : -1)
      out.push(line([220 - size * 0.42, 246 - arm], [220 + size * 0.42, 246 + arm], { stroke: hit > 0 ? 'ground' : 'accent', sw: 5.5 * zoom }))
    })
    return out
  },
}

const cut: Scene = {
  seconds: 12, still: 0.44,
  draw: (t) => {
    const shots = [0.3, 0.36, 0.34]
    const starts = [0, 0.3, 0.66]
    const shot = t < 0.3 ? 0 : t < 0.66 ? 1 : 2
    const k = (t - starts[shot]!) / shots[shot]!
    const out: Shape[] = [{ k: 'r', x: 20, y: 20, w: 128, h: 176, r: 3, fill: 'accent' }]
    const lines = [84, 96, 60, 92, 78, 96, 50, 88, 70]
    lines.forEach((w, i) => {
      const read = t * lines.length - i
      out.push({ k: 'r', x: 36, y: 36 + i * 17, w, h: 7, fill: 'mute' })
      if (read > 0) out.push({ k: 'r', x: 36, y: 36 + i * 17, w: w * Math.min(1, read), h: 7, fill: 'ground' })
    })
    const frame = [166, 20, 254, 176] as const
    out.push({ k: 'r', x: frame[0], y: frame[1], w: frame[2], h: frame[3], r: 4, fill: 'mute' })
    if (shot === 0) range(4).forEach((i) => {
      const up = move(k, 0.08 + i * 0.12, 0.3 + i * 0.12)
      out.push({ k: 'r', x: 200 + i * 48, y: 148 - 92 * up * (0.45 + i * 0.18), w: 34, h: 92 * up * (0.45 + i * 0.18), fill: 'main' })
    })
    if (shot === 1) {
      const c: Point = [293, 94]
      const grown = move(k, 0, 0.4)
      range(6).forEach((i) => {
        const a = (i / 6) * TAU + k * 0.9
        const p: Point = [c[0] + Math.cos(a) * 78 * grown, c[1] + Math.sin(a) * 50 * grown]
        out.push({ k: 'p', pts: [c, p], stroke: 'main', sw: 4 }, { k: 'c', x: p[0], y: p[1], r: 11, fill: 'main' })
      })
      out.push({ k: 'c', x: c[0], y: c[1], r: 21, fill: 'accent' })
    }
    if (shot === 2) out.push({ k: 'c', x: 293, y: 94, r: 54, stroke: 'main', sw: 10 }, { k: 'p', close: true, pts: [[274, 66], [274, 122], [322, 94]], fill: 'accent', o: move(k, 0, 0.25) })
    const said = [150, 116, 134][shot]!
    out.push({ k: 'r', x: 293 - said / 2, y: 168, w: said * Math.min(1, k * 1.6), h: 12, r: 3, fill: 'accent' })
    range(3).forEach((row) => {
      const y = 214 + row * 30
      let x = 20
      shots.forEach((share, i) => {
        const w = share * 400
        const inset = row === 1 ? 14 + i * 6 : 0
        const done = row === 0 ? 'main' : 'mute'
        out.push({ k: 'r', x: x + 2 + inset, y, w: w - 4 - inset, h: 23, r: 3, fill: i === shot && row === 0 ? 'accent' : done, o: row === 0 && i > shot ? 0.45 : 1 })
        x += w
      })
    })
    out.push({ k: 'r', x: 18 + t * 400, y: 204, w: 4, h: 104, fill: 'accent' })
    return out
  },
}

const duet: Scene = {
  seconds: 12, still: 0.5,
  draw: (t) => {
    const out: Shape[] = [
      { k: 'r', x: 30, y: 24, w: 380, h: 272, r: 8, fill: 'mute' },
      { k: 'r', x: 30, y: 24, w: 380, h: 30, r: 8, fill: 'main' },
      ...range(3).map((i): Shape => ({ k: 'c', x: 48 + i * 16, y: 39, r: 5, fill: 'ground' })),
    ]
    const fade = 1 - move(t, 0.93, 1)
    range(3).forEach((i) => {
      const y = 74 + i * 72
      const done = move(t, 0.06 + i * 0.27, 0.2 + i * 0.27) * fade
      out.push({ k: 'r', x: 50, y, w: 164, h: 58, r: 5, fill: 'ground' }, { k: 'r', x: 104, y: y + 16, w: 92, h: 9, fill: 'main' }, { k: 'r', x: 104, y: y + 34, w: 60, h: 9, fill: 'mute' })
      out.push({ k: 'c', x: 77, y: y + 29, r: 15, fill: done > 0.5 ? 'main' : 'mute' })
      if (done > 0) out.push({ k: 'p', pts: [[70, y + 29], [75, y + 35], [mix(75, 86, done), mix(y + 35, y + 22, done)]], stroke: 'accent', sw: 5 })
    })
    range(3).forEach((i) => {
      const y = 74 + i * 72
      const laid = move(t, 0.14 + i * 0.28, 0.3 + i * 0.28) * fade
      const edge: Point[] = [[228, y], [390, y], [390, y + 58], [228, y + 58], [228, y]]
      edge.slice(1).forEach((to, side) => {
        const from = edge[side]!
        const long = Math.hypot(to[0] - from[0], to[1] - from[1])
        range(Math.floor(long / 16)).forEach((d) => {
          const a = (d * 16 + 3) / long
          const b = (d * 16 + 11) / long
          out.push({ k: 'p', pts: [[mix(from[0], to[0], a), mix(from[1], to[1], a)], [mix(from[0], to[0], b), mix(from[1], to[1], b)]], stroke: 'main', sw: 3 })
        })
      })
      if (laid > 0) out.push({ k: 'r', x: 240, y: y + 14, w: 128 * laid, h: 11, fill: 'main', o: 0.8 }, { k: 'r', x: 240, y: y + 34, w: 84 * laid, h: 9, fill: 'main', o: 0.5 })
    })
    const pointer = (x: number, y: number): Shape => ({ k: 'p', close: true, pts: [[x, y], [x + 27, y + 19], [x + 14, y + 22], [x + 8, y + 35]], fill: 'accent', stroke: 'ground', sw: 4 })
    const hop = (from: number, i: number) => move(t, from + i * 0.27, from + 0.12 + i * 0.27)
    const left = 98 + 72 * (hop(0.2, 0) + hop(0.2, 1)) - 144 * move(t, 0.92, 1)
    const right = 96 + 72 * (hop(0.3, 0) + hop(0.3, 1)) - 144 * move(t, 0.92, 1)
    out.push(pointer(86 + 6 * Math.sin(t * TAU * 3), left), pointer(330 + 26 * Math.sin(t * TAU * 4), right))
    return out
  },
}

const clocks: Scene = {
  seconds: 11, still: 0.9,
  draw: (t) => {
    const now = seg(t, 0.03, 0.8) * 9.4
    const x = (seconds: number) => 20 + (seconds / 9.4) * 400
    const out: Shape[] = []
    const row = (y: number, runs: number, look: 'main' | 'accent') => {
      const at = Math.min(now, runs)
      out.push({ k: 't', x: 14, y, text: at.toFixed(1), size: 126, fill: look }, { k: 'r', x: 20, y: y + 16, w: 400, h: 30, fill: 'mute' })
      return at
    }
    const shared = row(98, 9.4, 'main')
    const turns = 18
    range(turns).forEach((i) => {
      const from = (i * 9.4) / turns
      const w = Math.min(shared, from + 9.4 / turns / 3) - from
      if (w > 0) out.push({ k: 'r', x: x(from), y: 114, w: x(w) - 20, h: 30, fill: 'main' })
    })
    const favoured = row(256, 3, 'accent')
    out.push({ k: 'r', x: 20, y: 272, w: x(favoured) - 20, h: 30, fill: 'accent' })
    return out
  },
}

export const apps = { rollback, map, cut, duet, clocks }
