import { startClips } from './clips.ts'
import { startCovers } from './covers.ts'
import { startGifs } from './gifs.ts'
import { startDateDisc, startJourney } from './journey.ts'
import { startSwitches } from './motion.ts'
import { startOrder } from './order.ts'
import { startTransitions } from './transitions.ts'
import { startZoom } from './zoom.ts'

startSwitches()
startTransitions()
startOrder()
startJourney()
startDateDisc()
startCovers()
startClips()
startGifs()
startZoom()

const stage = document.querySelector('[data-stage]')
if (stage) {
  const show = (e: Event) => {
    const slug = (e.target as Element).closest<HTMLElement>('[data-slug]')?.dataset.slug
    if (!slug) return
    for (const c of stage.querySelectorAll<HTMLElement>('.all-cover')) c.classList.toggle('is-shown', c.dataset.for === slug)
  }
  document.addEventListener('pointerover', show)
  document.addEventListener('focusin', show)
}
