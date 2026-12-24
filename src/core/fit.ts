import { clamp, mix } from './kit.ts'

export interface WidthTable { stops: number[]; weights: number[]; advance: Record<string, number[]> }
export interface FitLine { text: string; wdth: number; wght: number }
export interface Fit { size: number; lines: FitLine[] }

const FILL = 100

function widthAt(text: string, table: WidthTable, stop: number): number {
  let sum = 0
  for (const ch of text) sum += (table.advance[ch] ?? table.advance['n'] ?? [])[stop] ?? 0.6
  return sum
}

function solve(text: string, table: WidthTable, size: number): FitLine {
  const want = FILL / size
  let i = 1
  while (i < table.stops.length - 1 && widthAt(text, table, i) < want) i++
  const [a, b] = [widthAt(text, table, i - 1), widthAt(text, table, i)]
  const between = (values: number[]) => mix(values[i - 1]!, values[i]!, clamp((want - a) / (b - a)))
  return { text, wdth: between(table.stops), wght: between(table.weights) }
}

export const joints = (name: string): string[] => name.split(/(?<=[_\-./])|(?<=[a-z0-9])(?=[A-Z])/)

function balance(name: string, n: number): string[] {
  const parts = joints(name)
  const target = name.length / n
  const lines = ['']
  for (const part of parts) {
    const at = lines.length - 1
    const current = lines[at]!
    const overshoot = Math.abs(current.length + part.length - target) > Math.abs(current.length - target)
    if (current && overshoot && lines.length < n) lines.push(part)
    else lines[at] = current + part
  }
  return lines
}

export function fitTitle(name: string, table: WidthTable, limits: { max: number; min: number }): Fit {
  let best: Fit | undefined
  for (let n = 1; n <= 4; n++) {
    const lines = balance(name, n)
    const narrowest = Math.max(...lines.map((l) => widthAt(l, table, 0)))
    const size = Math.min(limits.max / (1 + 0.2 * (lines.length - 1)), FILL / narrowest)
    best = { size, lines: lines.map((l) => solve(l, table, size)) }
    if (size >= limits.min || lines.length < n) break
  }
  return best!
}
