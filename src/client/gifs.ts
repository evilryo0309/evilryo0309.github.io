/** Test Exclusion: scrolling and the DOM. tests/browser/gifs.test.ts covers when each GIF loads and shows, and what it says. */
import { motionOn, onMotion } from './motion.ts'

export function startGifs() {
  for (const frame of document.querySelectorAll<HTMLElement>('[data-gif]')) {
    const still = frame.querySelector('img')!
    const gif = new Image()
    const say = () => { gif.alt = still.alt }
    say()
    // The language switch rewrites the still's text, also while the GIF is off the page.
    new MutationObserver(say).observe(still, { attributeFilter: ['alt'] })
    let near = false
    const sync = () => {
      if (!near || !motionOn()) return gif.remove()
      gif.src ||= frame.dataset.gif!
      frame.append(gif)
    }
    new IntersectionObserver((entries) => {
      near = entries.at(-1)!.isIntersecting
      sync()
    }, { rootMargin: '200px 0px' }).observe(frame)
    onMotion(sync)
  }
}
