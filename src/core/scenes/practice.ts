import { H, type Point, type Scene, type Shape } from '../scene.ts'
import { TAU, clamp, ease, frac, mix, move, range, scatter, seg, swell } from '../kit.ts'

const heart = (cx: number, cy: number, s: number): Point[] =>
  range(40).map((i) => {
    const a = (i / 40) * TAU
    return [cx + (s * 16 * Math.sin(a) ** 3) / 17, cy - (s * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a))) / 17]
  })

const hearts: Scene = {
  seconds: 9, still: 0.44,
  draw: (t) => {
    const level = move(t, 0.03, 0.66) * (1 - move(t, 0.86, 0.98))
    const out: Shape[] = []
    range(5).forEach((i) => {
      const x = 60 + i * 80
      const full = Math.floor((level * 5 - i) * 4 + 0.001) / 4
      const pts = heart(x, 104, 34 + (level * 5 > i && level * 5 < i + 1 ? 3 * swell(frac(t * 9)) : 0))
      out.push({ k: 'p', pts, close: true, fill: 'mute' })
      if (full > 0) out.push({ k: 'p', pts, close: true, fill: 'main', clip: [x - 40, 46, 80 * Math.min(1, full), 130] })
    })
    const lit = Math.floor(level * 34 + 0.001)
    range(34).forEach((i) => out.push({ k: 'r', x: 26 + (i % 17) * 23, y: 184 + Math.floor(i / 17) * 54, w: 15, h: 44, fill: i === lit - 1 ? 'accent' : i < lit ? 'main' : 'mute' }))
    return out
  },
}

const gantt: Scene = {
  seconds: 10, still: 0.63,
  draw: (t) => {
    const order = [0, 1, 2, 3, 0, 1, 2, 3, 0, 2, 3, 2]
    const cell = 400 / order.length
    const head = t * order.length
    return [
      ...range(4).map((r): Shape => ({ k: 'r', x: 20, y: 30 + r * 68, w: 400, h: 56, fill: 'mute' })),
      ...order.map((job, i): Shape => ({ k: 'r', x: 20 + i * cell, y: 30 + job * 68, w: cell * seg(head, i, i + 1), h: 56, fill: Math.floor(head) === i ? 'accent' : 'main', o: 1 - move(t, 0.97, 1) })),
      { k: 'r', x: 18 + t * 400, y: 14, w: 4, h: 292, fill: 'main' },
    ]
  },
}

const bits: Scene = {
  seconds: 12, still: 0.03,
  draw: (t) => {
    const words = [0b10110010, 0b01101110, 0b11100101, 0b00101101]
    const out: Shape[] = []
    words.forEach((word, r) => {
      const step = t * 8
      const whole = Math.floor(step)
      const slide = move(frac(step), 0.55 + r * 0.08, 0.72 + r * 0.08)
      range(9).forEach((c) => {
        const on = (word >> (7 - ((c + whole) % 8))) & 1
        const x = 22 + (c - slide) * 50
        const y = 24 + r * 71
        out.push({ k: 'r', x, y, w: 44, h: 60, fill: on ? 'main' : 'mute', clip: [20, 0, 400, H], o: on ? 1 : 0.6 })
        if (on && c === 0) out.push({ k: 'r', x, y, w: 44, h: 60, fill: 'accent', clip: [20, 0, 400, H] })
      })
    })
    return out
  },
}

const shaders: Scene = {
  seconds: 10, still: 0.11,
  draw: (t) => {
    const a = t * TAU
    return range(49).flatMap((i): Shape[] => {
      const c = i % 7
      const r = Math.floor(i / 7)
      const x = 58 + c * 54
      const y = 28 + r * 44
      const own = scatter(i, 6)
      const R = 19.5
      const lift = 0.5 + own * 0.45
      const lx = Math.cos(a + own * 1.4 + c * 0.18)
      const ly = Math.sin(a + own * 1.4 + r * 0.18)
      const out: Shape[] = [{ k: 'c', x, y, r: R, fill: 'mute' }]
      if (c === 3) range(4).forEach((b) => out.push({ k: 'c', x: x + lx * b * 3, y: y + ly * b * 3, r: R - b * 5, fill: b % 2 ? 'mute' : 'main' }))
      else if (c === 5) out.push({ k: 'c', x, y, r: R - 3, stroke: 'main', sw: 6 })
      else out.push({ k: 'c', x: x + lx * R * (1 - lift), y: y + ly * R * (1 - lift), r: R * lift, fill: 'main' })
      if (c !== 5) out.push({ k: 'c', x: x + lx * R * 0.5, y: y + ly * R * 0.5, r: 2 + own * 3, fill: 'accent' })
      return out
    })
  },
}

const pipes: Scene = {
  seconds: 8, still: 0.4,
  draw: (t) => {
    const at = t * 9 - 0.5
    const out: Shape[] = []
    range(8).forEach((i) => {
      const x = 46 + (i % 4) * 98
      const y = i < 4 ? 90 : 230
      const heat = clamp(1 - Math.abs(at - i))
      const role = heat > 0.45 ? 'accent' : 'main'
      out.push({ k: 'r', x: x - 24, y: y - 50, w: 13, h: 100, fill: role })
      out.push({ k: 'p', close: true, pts: [[x, y - 50], [x + 22, y - 50], [x + 58 + heat * 6, y], [x + 22, y + 50], [x, y + 50], [x + 34 + heat * 6, y]], fill: role })
    })
    return out
  },
}

const checkstyle: Scene = {
  seconds: 10, still: 0.42,
  draw: (t) => {
    const lines = [[34, 210], [96, 250], [70, 170], [150, 190], [118, 236], [60, 150], [132, 200], [48, 120]]
    const indent = [0, 1, 1, 2, 2, 2, 1, 0]
    const scan = seg(t, 0.06, 0.74) * 9 - 0.5
    const messy = move(t, 0.88, 1)
    const out: Shape[] = range(3).map((i) => ({ k: 'r', x: 28 + i * 48, y: 14, w: 3, h: 292, fill: 'mute' }))
    lines.forEach(([x, w], i) => {
      const fixed = ease(scan - i) * (1 - messy)
      out.push({ k: 'r', x: mix(x!, 28 + indent[i]! * 48, fixed), y: 22 + i * 35.5, w: w!, h: 22, fill: Math.floor(scan) === i && t < 0.8 ? 'accent' : fixed > 0.5 ? 'main' : 'mute' })
    })
    return out
  },
}

export const practice = { hearts, gantt, bits, shaders, pipes, checkstyle }
