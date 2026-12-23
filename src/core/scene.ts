import { TAU, clamp } from './kit.ts'

export const W = 440
export const H = 320

export type Role = 'ground' | 'main' | 'accent' | 'mute'
export type Palette = Record<Role, string>
export type Point = readonly [number, number]
export type Box = readonly [x: number, y: number, w: number, h: number]

interface Look { fill?: Role; stroke?: Role; sw?: number; o?: number; clip?: Box }
export type Shape = Look &
  (
    | { k: 'r'; x: number; y: number; w: number; h: number; r?: number }
    | { k: 'c'; x: number; y: number; r: number }
    | { k: 'p'; pts: Point[]; close?: boolean }
    | { k: 'a'; x: number; y: number; r: number; from: number; to: number; pie?: boolean }
    | { k: 't'; x: number; y: number; text: string; size: number; align?: 'left' | 'center' | 'right' }
  )

export interface Scene {
  seconds: number
  still: number
  draw: (t: number) => Shape[]
}

const n = (v: number) => String(Math.round(v * 100) / 100)

function arcEnds(s: { x: number; y: number; r: number; from: number; to: number }) {
  const at = (a: number): Point => [s.x + s.r * Math.cos(a), s.y + s.r * Math.sin(a)]
  return { a: at(s.from), b: at(s.to), large: Math.abs(s.to - s.from) > Math.PI ? 1 : 0, sweep: s.to > s.from ? 1 : 0 }
}

/** `glyphs` turns text into an outline, because an SVG used as an image cannot load the page's fonts. */
export function toSvg(shapes: Shape[], palette: Palette, glyphs?: (text: string, size: number) => { d: string; width: number }): string {
  let clips = ''
  let count = 0
  const body = shapes.map((s) => {
    let look = ` fill="${s.fill ? palette[s.fill] : 'none'}"`
    if (s.stroke) look += ` stroke="${palette[s.stroke]}" stroke-width="${n(s.sw ?? 2)}" stroke-linecap="round" stroke-linejoin="round"`
    if (s.o !== undefined && s.o < 1) look += ` opacity="${n(s.o)}"`
    if (s.clip) {
      const [x, y, w, h] = s.clip
      clips += `<clipPath id="k${++count}"><rect x="${n(x)}" y="${n(y)}" width="${n(Math.max(0, w))}" height="${n(Math.max(0, h))}"/></clipPath>`
      look += ` clip-path="url(#k${count})"`
    }
    switch (s.k) {
      case 'r': return `<rect x="${n(s.x)}" y="${n(s.y)}" width="${n(Math.max(0, s.w))}" height="${n(Math.max(0, s.h))}"${s.r ? ` rx="${n(s.r)}"` : ''}${look}/>`
      case 'c': return `<circle cx="${n(s.x)}" cy="${n(s.y)}" r="${n(Math.max(0, s.r))}"${look}/>`
      case 'p': return `<path d="M${s.pts.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}${s.close ? 'Z' : ''}"${look}/>`
      case 'a': {
        const { a, b, large, sweep } = arcEnds(s)
        const arc = `${n(a[0])} ${n(a[1])}A${n(s.r)} ${n(s.r)} 0 ${large} ${sweep} ${n(b[0])} ${n(b[1])}`
        return `<path d="${s.pie ? `M${n(s.x)} ${n(s.y)}L${arc}Z` : `M${arc}`}"${look}/>`
      }
      case 't': {
        if (!glyphs) return ''
        const g = glyphs(s.text, s.size)
        const x = s.x - (s.align === 'center' ? g.width / 2 : s.align === 'right' ? g.width : 0)
        return `<path transform="translate(${n(x)} ${n(s.y)}) scale(1 -1)" d="${g.d}"${look}/>`
      }
    }
  }).join('')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><rect width="${W}" height="${H}" fill="${palette.ground}"/>${clips ? `<defs>${clips}</defs>` : ''}${body}</svg>`
}

export function paint(ctx: CanvasRenderingContext2D, shapes: Shape[], palette: Palette): void {
  ctx.fillStyle = palette.ground
  ctx.fillRect(0, 0, W, H)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const s of shapes) {
    ctx.save()
    if (s.clip) {
      ctx.beginPath()
      ctx.rect(s.clip[0], s.clip[1], Math.max(0, s.clip[2]), Math.max(0, s.clip[3]))
      ctx.clip()
    }
    ctx.globalAlpha = clamp(s.o ?? 1)
    if (s.fill) ctx.fillStyle = palette[s.fill]
    if (s.k === 't') {
      ctx.font = `800 ${s.size}px Anybody, sans-serif`
      ctx.textAlign = s.align ?? 'left'
      ctx.fillText(s.text, s.x, s.y)
    } else {
      ctx.beginPath()
      if (s.k === 'r') ctx.roundRect(s.x, s.y, Math.max(0, s.w), Math.max(0, s.h), s.r ?? 0)
      else if (s.k === 'c') ctx.arc(s.x, s.y, Math.max(0, s.r), 0, TAU)
      else if (s.k === 'a') {
        if (s.pie) ctx.moveTo(s.x, s.y)
        ctx.arc(s.x, s.y, s.r, s.from, s.to, s.to < s.from)
        if (s.pie) ctx.closePath()
      } else {
        s.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
        if (s.close) ctx.closePath()
      }
      if (s.fill) ctx.fill()
      if (s.stroke) {
        ctx.strokeStyle = palette[s.stroke]
        ctx.lineWidth = s.sw ?? 2
        ctx.stroke()
      }
    }
    ctx.restore()
  }
}

export type Tone = 'dark' | 'tint' | 'paper'

export function paletteFor(hue: number, tone: Tone): Palette {
  const h = Math.round(hue)
  if (tone === 'tint') return { ground: `oklch(0.77 0.135 ${h})`, main: `oklch(0.2 0.045 ${h})`, accent: 'oklch(0.975 0.012 85)', mute: `oklch(0.665 0.13 ${h})` }
  if (tone === 'paper') return { ground: `oklch(0.93 0.025 ${h})`, main: `oklch(0.36 0.1 ${h})`, accent: `oklch(0.62 0.19 ${h})`, mute: `oklch(0.83 0.05 ${h})` }
  return { ground: `oklch(0.235 0.045 ${h})`, main: `oklch(0.77 0.135 ${h})`, accent: 'oklch(0.965 0.012 85)', mute: `oklch(0.375 0.07 ${h})` }
}
