/** Test Exclusion: layout, scroll and canvas; the arithmetic is in core/timeline. */
import { ease, mix } from '../core/kit.ts'
import { approach, dayAtScroll, hueOf, momentOf, type Anchor } from '../core/timeline.ts'
import { drawDisc, sized } from './disc.ts'
import { motionOn, onMotion } from './motion.ts'
import { onOrder } from './order.ts'
import { save, saved } from './storage.ts'

const DIGITS = '800 condensed 100px Anybody'
const DOT = 26
const RIM = 1.2

const PHONE = matchMedia('(max-width: 860px)')
const monthDay = (day: number) => new Date(Math.round(day) * 86_400_000).toISOString().slice(5, 10)

function placeOf(el: HTMLElement) {
  let x = 0
  let y = 0
  for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null) { x += e.offsetLeft; y += e.offsetTop }
  return { x, y }
}

export function startJourney() {
  const sky = document.querySelector<HTMLElement>('[data-sky]')
  if (!sky) return
  const root = document.documentElement
  const home = document.querySelector<HTMLElement>('[data-disc-home]')!
  const disc = sky.querySelector<HTMLCanvasElement>('[data-disc]')!
  const horizon = sky.querySelector<HTMLElement>('.horizon')!
  const now = document.querySelector<HTMLElement>('[data-now]')!
  const nowYear = document.querySelector<HTMLElement>('[data-now-year]')!
  const nowCtx = sized(now.querySelector('canvas')!, DOT)
  const dock = document.querySelector<HTMLElement>('[data-dock]')!
  const range = { first: Number(sky.dataset.first), last: Number(sky.dataset.last) }
  const cards = [...document.querySelectorAll<HTMLElement>('.card')]
  const dayOf = (c: HTMLElement) => Number(c.dataset.day)
  const yearOnly = new Set(cards.filter((c) => 'yearOnly' in c.dataset).map(dayOf))
  const moments = cards.map(dayOf).filter((d) => !yearOnly.has(d)).map(momentOf)
  const tinted = [sky, dock, ...document.querySelectorAll<HTMLElement>('.bar, .journey-head, .end')]

  let anchors: Anchor[] = []
  let geo = { size: 0, small: false, from: { x: 0, y: 0, r: 0 }, to: { x: 0, y: 0, r: 0 }, vh: 0 }
  let ctx: CanvasRenderingContext2D
  let shown = { turn: 0, year: 0 }
  let hueShown = -1
  let yearShown = 0
  let drawn = ''

  const measure = () => {
    const vw = root.clientWidth
    const vh = innerHeight
    const small = PHONE.matches
    anchors = cards.map((c) => {
      const pair = !small && c.parentElement!.classList.contains('row-pair')
      const at = pair && c.previousElementSibling ? 0.72 : pair && c.nextElementSibling ? 0.22 : 0.42
      return { y: placeOf(c).y + c.offsetHeight * at, day: dayOf(c) }
    }).sort((a, b) => a.y - b.y)
    const place = placeOf(home)
    const half = home.offsetWidth / 2
    const from = { x: place.x + half, y: place.y + half, r: small ? half : half / RIM }
    const to = small ? from : { x: vw * 0.255, y: vh * 0.47, r: Math.min(vw * 0.17, vh * 0.31) }
    const size = Math.ceil(Math.max(from.r, to.r) * 2.75)
    geo = { size, small, from, to, vh }
    ctx = sized(disc, size)
    drawn = ''
  }

  const target = (at: number) => {
    const day = at < 4 ? anchors[0]!.day : dayAtScroll(anchors, at + geo.vh * 0.46)
    return { day, ...momentOf(day) }
  }

  const render = (at: number, { day, year }: ReturnType<typeof target>) => {
    const raw = geo.small ? 0 : at / (geo.vh * 0.85)
    const k = motionOn() ? ease(raw) : raw > 0.5 ? 1 : 0
    const x = mix(geo.from.x, geo.to.x, k)
    const y = mix(geo.from.y, geo.to.y, k)
    const r = mix(geo.from.r, geo.to.r, k)
    const hue = hueOf(day - (year - shown.year) * 365, range)
    disc.style.transform = `translate(${(x - geo.size / 2).toFixed(1)}px, ${(y - geo.size / 2).toFixed(1)}px)`
    horizon.style.transform = `translateY(${y.toFixed(1)}px) scaleX(${mix(1, 0.49, k).toFixed(3)})`
    const marks = moments.filter((m) => m.year === Math.round(shown.year)).map((m) => m.turn)
    const label = Math.abs(shown.year - year) < 0.5 && !yearOnly.has(day) ? monthDay(day) : undefined
    const look = [r, shown.turn, shown.year, hue, label].join()
    if (look !== drawn && (!geo.small || at < geo.vh)) {
      drawn = look
      drawDisc(ctx, geo.size, r, { turn: shown.turn, year: shown.year, hue, marks, label, detail: geo.small ? 'year' : 'full' })
    }
    if (Math.abs(hue - hueShown) >= 1) {
      hueShown = hue
      root.style.setProperty('--page-h', hue.toFixed(0))
      for (const el of tinted) el.style.setProperty('--h', hue.toFixed(0))
    }
    if (now.classList.toggle('is-on', geo.small && at > geo.from.y + geo.from.r * 0.6)) {
      drawDisc(nowCtx, DOT, 12.5, { turn: shown.turn, year, hue, marks: [], detail: 'dot' })
    }
    dock.classList.toggle('is-docked', raw > 0.75)
    if (year !== yearShown) {
      yearShown = year
      nowYear.textContent = String(year)
      for (const a of dock.querySelectorAll('a')) a.toggleAttribute('aria-current', a.dataset.year === String(year))
    }
  }

  let frame = 0
  let before = 0
  const step = (time: number) => {
    const dt = Math.min(0.05, (time - before) / 1000 || 0.016)
    before = time
    const at = scrollY
    const goal = target(at)
    if (motionOn()) {
      shown.turn = approach(shown.turn, goal.turn, dt, { halfLife: 0.07, maxRate: 2.4 })
      shown.year = approach(shown.year, goal.year, dt, { halfLife: 0.13, maxRate: 9 })
    } else shown = { turn: goal.turn, year: goal.year }
    render(at, goal)
    frame = shown.turn !== goal.turn || shown.year !== goal.year ? requestAnimationFrame(step) : 0
  }
  const wake = () => { if (!frame) { before = performance.now(); frame = requestAnimationFrame(step) } }

  const begin = () => {
    const firstVisit = !saved('sessionStorage', 'seen') && save('sessionStorage', 'seen', '1')
    shown = firstVisit && motionOn() && scrollY <= 4 ? { turn: 0, year: momentOf(range.first).year } : target(scrollY)
    document.fonts.load(DIGITS, '2026').then(() => { drawn = ''; wake() })
    addEventListener('scroll', wake, { passive: true })
    onMotion(wake)
    onOrder(() => { measure(); wake() })
  }
  // The observer calls once at the start, right after the page's own layout, so measuring then costs no layout of its own.
  let begun = false
  new ResizeObserver(() => {
    measure()
    if (!begun) begin()
    begun = true
    wake()
  }).observe(document.body)
}

export function startDateDisc() {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-date-disc]')
  if (!canvas || !canvas.clientWidth) return
  const size = canvas.clientWidth
  const day = Number(canvas.dataset.day)
  const range = { first: Number(canvas.dataset.first), last: Number(canvas.dataset.last) }
  const marks = canvas.dataset.days!.split(',').map((d) => momentOf(Number(d)).turn)
  const detail = 'yearOnly' in canvas.dataset ? 'year' : 'full'
  document.fonts.load(DIGITS, '2026').then(() => {
    drawDisc(sized(canvas, size), size, size * 0.41, { ...momentOf(day), hue: hueOf(day, range), marks, detail })
  })
}
