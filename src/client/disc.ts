/** Test Exclusion: canvas drawing; the numbers it shows come from core/timeline. */
import { TAU, clamp } from '../core/kit.ts'
import { odometer } from '../core/timeline.ts'

export interface DiscView {
  turn: number
  year: number
  hue: number
  marks: number[]
  label?: string
  detail: 'dot' | 'year' | 'full'
}

const TOP = -TAU / 4
const FONT = 'Anybody'

function digits(ctx: CanvasRenderingContext2D, year: number, r: number) {
  const size = r * 0.93
  ctx.font = `800 condensed ${size}px ${FONT}, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  const step = ctx.measureText('0').width * 0.985
  const cap = size * 0.71
  odometer(year).forEach((v, i) => {
    const x = (i - 1.5) * step
    const whole = Math.floor(v)
    const roll = v - whole
    ctx.save()
    ctx.beginPath()
    ctx.rect(x - step / 2 - 2, -cap * 0.56, step + 4, cap * 1.12)
    ctx.clip()
    ctx.fillText(String(whole % 10), x, cap / 2 + roll * cap * 1.25)
    if (roll > 0) ctx.fillText(String((whole + 1) % 10), x, cap / 2 + (roll - 1) * cap * 1.25)
    ctx.restore()
  })
}

export function drawDisc(ctx: CanvasRenderingContext2D, size: number, r: number, view: DiscView) {
  const { turn, hue } = view
  const dated = view.detail !== 'dot'
  const tint = `oklch(0.8 0.135 ${hue})`
  const shade = `oklch(0.235 0.045 ${hue})`
  const ink = 'oklch(0.965 0.012 85)'
  const end = TOP + clamp(turn, 0.0001) * TAU
  ctx.save()
  ctx.clearRect(0, 0, size, size)
  ctx.translate(size / 2, size / 2)
  ctx.beginPath()
  ctx.arc(0, 0, r, 0, TAU)
  ctx.fillStyle = shade
  ctx.fill()
  if (dated) { ctx.fillStyle = ink; digits(ctx, view.year, r) }

  ctx.save()
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.arc(0, 0, r, TOP, end)
  ctx.closePath()
  ctx.clip()
  ctx.fillStyle = tint
  ctx.fillRect(-r, -r, r * 2, r * 2)
  if (dated) { ctx.fillStyle = `oklch(0.17 0.04 ${hue})`; digits(ctx, view.year, r) }
  ctx.restore()

  if (view.detail !== 'full') { ctx.restore(); return }

  ctx.strokeStyle = `oklch(0.5 0.07 ${hue})`
  ctx.lineWidth = 1.5
  ctx.beginPath()
  ctx.arc(0, 0, r * 1.055, 0, TAU)
  ctx.stroke()
  ctx.font = `500 ${Math.max(12, r * 0.046)}px ${FONT}, sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = `oklch(0.72 0.05 ${hue})`
  for (let m = 0; m < 12; m++) {
    const a = TOP + (m / 12) * TAU
    ctx.beginPath()
    ctx.moveTo(Math.cos(a) * r * 1.055, Math.sin(a) * r * 1.055)
    ctx.lineTo(Math.cos(a) * r * 1.09, Math.sin(a) * r * 1.09)
    ctx.stroke()
    const mid = a + TAU / 24
    const nearHand = Math.abs(((((m + 0.5) / 12 - turn) % 1) + 1.5) % 1 - 0.5) < 0.034
    if (nearHand) continue
    ctx.fillText(String(m + 1), Math.cos(mid) * r * 1.115, Math.sin(mid) * r * 1.115)
  }
  for (const mark of view.marks) {
    const a = TOP + mark * TAU
    ctx.beginPath()
    ctx.arc(Math.cos(a) * r * 1.055, Math.sin(a) * r * 1.055, Math.max(3.5, r * 0.014), 0, TAU)
    ctx.fillStyle = ink
    ctx.fill()
  }
  ctx.strokeStyle = ink
  ctx.lineWidth = Math.max(2.5, r * 0.011)
  ctx.lineCap = 'butt'
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(Math.cos(end) * r * 1.16, Math.sin(end) * r * 1.16)
  ctx.stroke()
  if (view.label) {
    ctx.font = `700 ${Math.max(13, r * 0.058)}px ${FONT}, sans-serif`
    ctx.fillStyle = tint
    ctx.textAlign = Math.cos(end) > 0.35 ? 'left' : Math.cos(end) < -0.35 ? 'right' : 'center'
    ctx.fillText(view.label, Math.cos(end) * r * 1.2, Math.sin(end) * r * 1.225)
  }
  ctx.restore()
}

export function sized(canvas: HTMLCanvasElement, size: number): CanvasRenderingContext2D {
  const dpr = Math.min(2, devicePixelRatio || 1)
  const px = Math.round(size * dpr)
  if (canvas.width !== px || canvas.height !== px) canvas.width = canvas.height = px
  canvas.style.width = canvas.style.height = `${size}px`
  const ctx = canvas.getContext('2d')!
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  return ctx
}
