/** Test Exclusion: canvas and pointer events. tests/browser covers play and pause. */
import { clamp } from '../core/kit.ts'
import { H, W, paint, paletteFor, type Tone } from '../core/scene.ts'
import { sceneFor } from '../core/scenes/index.ts'
import { motionOn, onMotion } from './motion.ts'

interface Player { seen: boolean; wake: number; scrub: number | null; time: number; seconds: number; draw?: () => void }

const FRAME = 1000 / 30
const touch = matchMedia('(hover: none)').matches

function playerFor(box: HTMLElement): Player {
  const canvas = box.querySelector('canvas')
  const p: Player = { seen: false, wake: Math.max(touch ? 0.35 : 0.05, Number(box.dataset.wake ?? 0)), scrub: null, time: 0, seconds: 0 }
  if (!canvas) return p
  const { seconds, still, draw } = sceneFor(canvas.dataset.scene, canvas.dataset.date!)
  const palette = paletteFor(Number(canvas.dataset.hue), canvas.dataset.tone as Tone)
  p.seconds = seconds
  p.time = still * seconds
  p.draw = () => {
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const width = Math.round(canvas.clientWidth * Math.min(touch ? 1.5 : 2, devicePixelRatio || 1))
    if (!width) return
    if (canvas.width !== width) { canvas.width = width; canvas.height = Math.round((width * H) / W) }
    ctx.setTransform(width / W, 0, 0, width / W, 0, 0)
    paint(ctx, draw(Math.min(0.9999, p.scrub ?? (p.time / seconds) % 1)), palette)
    canvas.classList.add('is-drawn')
  }
  return p
}

function letScrub(box: HTMLElement, p: Player) {
  box.addEventListener('pointermove', (e) => {
    if (!motionOn()) return
    const r = box.getBoundingClientRect()
    p.scrub = clamp((e.clientX - r.left) / r.width)
    box.style.setProperty('--scrub', p.scrub.toFixed(4))
    box.classList.add('is-scrubbing')
  })
  box.addEventListener('pointerleave', () => {
    if (p.scrub !== null) p.time = p.scrub * p.seconds
    p.scrub = null
    box.classList.remove('is-scrubbing')
  })
}

export function startCovers() {
  const players = new Map<Element, Player>()
  for (const box of document.querySelectorAll<HTMLElement>('[data-cover]')) {
    const p = playerFor(box)
    players.set(box, p)
    if (!touch) letScrub(box, p)
  }

  const all = [...players.values()]
  let ready = false
  let running = false
  let last = 0
  const tick = (now: number) => {
    if (!running) return
    requestAnimationFrame(tick)
    if (now - last < FRAME - 2) return
    const dt = Math.min(0.1, (now - last) / 1000)
    last = now
    for (const p of all) if (p.seen && p.draw) { p.time += dt; p.draw() }
  }
  const sync = () => {
    const go = ready && motionOn() && !document.hidden && all.some((p) => p.seen && p.draw)
    if (go && !running) { last = performance.now(); requestAnimationFrame(tick) }
    running = go
  }

  const watch = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const p = players.get(e.target)!
      p.seen = e.intersectionRatio >= p.wake
      e.target.classList.toggle('is-asleep', !p.seen)
    }
    sync()
  }, { threshold: [...new Set(all.map((p) => p.wake))] })
  for (const box of players.keys()) watch.observe(box)

  document.addEventListener('visibilitychange', sync)
  onMotion(sync)
  document.fonts.ready.then(() => { ready = true; sync() })
}
