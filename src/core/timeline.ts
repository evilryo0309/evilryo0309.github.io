import { clamp, mix, seg } from './kit.ts'

const DAY = 86_400_000

export interface Anchor { y: number; day: number }
export interface Moment { year: number; turn: number }
export interface DayRange { first: number; last: number }

export const dayNumber = (iso: string): number => Math.round(Date.parse(`${iso.length === 4 ? `${iso}-01-01` : iso}T00:00:00Z`) / DAY)

const newYear = (year: number) => Date.UTC(year, 0, 1) / DAY

export function momentOf(day: number): Moment {
  const year = new Date(Math.floor(day) * DAY).getUTCFullYear()
  const start = newYear(year)
  return { year, turn: (day - start) / (newYear(year + 1) - start) }
}

const REST = 0.28

export function dayAtScroll(anchors: readonly Anchor[], y: number): number {
  const first = anchors[0]
  if (!first) throw new Error('no anchors')
  if (y <= first.y) return first.day
  for (let i = 1; i < anchors.length; i++) {
    const a = anchors[i - 1]!
    const b = anchors[i]!
    if (y > b.y) continue
    const k = b.y === a.y ? 1 : (y - a.y) / (b.y - a.y)
    if (momentOf(a.day).year !== momentOf(b.day).year) return k < 0.5 ? a.day : b.day
    return mix(a.day, b.day, seg(k, REST, 1 - REST))
  }
  return anchors[anchors.length - 1]!.day
}

export function odometer(year: number): number[] {
  const whole = Math.floor(year)
  const part = year - whole
  return [1000, 100, 10, 1].map((unit) => {
    const digit = Math.floor(whole / unit) % 10
    const carrying = whole % unit === unit - 1
    return carrying ? digit + part : digit
  })
}

const HUE_NOW = 72
const HUE_SPAN = 186

export function hueOf(day: number, range: DayRange): number {
  const age = range.last === range.first ? 0 : (range.last - day) / (range.last - range.first)
  return (((HUE_NOW - HUE_SPAN * clamp(age)) % 360) + 360) % 360
}

export function approach(now: number, target: number, dt: number, limits: { halfLife: number; maxRate: number }): number {
  const gap = target - now
  if (Math.abs(gap) < 0.0005) return target
  const wanted = gap * (1 - 0.5 ** (dt / limits.halfLife))
  const most = limits.maxRate * dt
  return now + clamp(wanted, -most, most)
}
