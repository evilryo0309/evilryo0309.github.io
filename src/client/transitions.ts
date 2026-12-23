/** Test Exclusion: browser navigation events. */
import { motionOn } from './motion.ts'
import { save, saved } from './storage.ts'

type Reveal = Event & { viewTransition?: { skipTransition(): void; finished: Promise<void> } | null }
type Nav = { activation?: { from?: { url: string | null } | null } | null }

const coverOf = (path: string) =>
  [...document.querySelectorAll<HTMLAnchorElement>('.card-link, .reel a')]
    .filter((a) => a.pathname === path)
    .map((a) => a.querySelector<HTMLElement>('.cover')!)
    .find((c) => { const r = c.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight })

export function startTransitions() {
  const root = document.documentElement
  document.addEventListener('click', (e) => {
    const link = (e.target as Element).closest?.('a')
    if (!link) return
    save('sessionStorage', 'iris', `${Math.round((e.clientX / innerWidth) * 100)}% ${Math.round((e.clientY / innerHeight) * 100)}%`)
    const cover = link.querySelector<HTMLElement>('.cover')
    if (!cover) return
    document.querySelectorAll<HTMLElement>('.work-cover .cover').forEach((c) => { c.style.viewTransitionName = 'none' })
    cover.style.viewTransitionName = 'cover'
  })
  addEventListener('pagereveal', (e) => {
    const { viewTransition } = e as Reveal
    if (!viewTransition) return
    if (!motionOn()) return viewTransition.skipTransition()
    const [x, y] = (saved('sessionStorage', 'iris') ?? '50% 50%').split(' ')
    root.style.setProperty('--ix', x!)
    root.style.setProperty('--iy', y!)
    const from = (window as unknown as { navigation?: Nav }).navigation?.activation?.from?.url
    const cover = from && !document.querySelector('.work-cover') ? coverOf(new URL(from).pathname) : undefined
    if (cover) {
      cover.style.viewTransitionName = 'cover'
      viewTransition.finished.finally(() => { cover.style.viewTransitionName = '' })
    }
  })
  addEventListener('pageshow', (e) => {
    if (e.persisted) document.querySelectorAll<HTMLElement>('.card .cover, .reel .cover, .beside .cover').forEach((c) => { c.style.viewTransitionName = '' })
  })
}
