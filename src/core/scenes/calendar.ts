import type { Scene, Shape } from '../scene.ts'
import { dayNumber, momentOf } from '../timeline.ts'
import { TAU, clamp, move, range } from '../kit.ts'

const TOP = -TAU / 4

export const calendar = (date: string): Scene => ({
  seconds: 10, still: 0.6,
  draw: (t) => {
    const { turn, year } = momentOf(dayNumber(date))
    const cx = 172
    const cy = 160
    const r = 112
    const goal = date.length === 4 ? 1 : turn
    const now = goal * move(t, 0.04, 0.5) * (1 - move(t, 0.86, 1))
    const hand = TOP + clamp(now, 0.0005, 0.9995) * TAU
    const [, month, day] = date.split('-')
    const label = (text: string, y: number, size: number): Shape => ({ k: 't', x: 416, y, text, size, align: 'right', fill: 'accent' })
    return [
      { k: 'c', x: cx, y: cy, r, fill: 'mute' },
      { k: 'a', x: cx, y: cy, r, from: TOP, to: hand, pie: true, fill: 'main' },
      ...range(12).map((m): Shape => {
        const a = TOP + (m / 12) * TAU
        return { k: 'p', pts: [[cx + Math.cos(a) * (r + 12), cy + Math.sin(a) * (r + 12)], [cx + Math.cos(a) * (r + 22), cy + Math.sin(a) * (r + 22)]], stroke: 'main', sw: 5 }
      }),
      { k: 'p', pts: [[cx, cy], [cx + Math.cos(hand) * (r + 26), cy + Math.sin(hand) * (r + 26)]], stroke: 'accent', sw: 6 },
      ...(month && day ? [label(month, 150, 88), label(day, 238, 88)] : [label(String(year).slice(0, 2), 150, 88), label(String(year).slice(2), 238, 88)]),
    ]
  },
})
