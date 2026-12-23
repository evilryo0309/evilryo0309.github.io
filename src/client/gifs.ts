/** Test Exclusion: scrolling and the DOM. tests/browser/gifs.test.ts covers when each GIF loads and shows. */
import { motionOn, onMotion } from './motion.ts'

export function startGifs() {
  for (const frame of document.querySelectorAll<HTMLElement>('[data-gif]')) {
    const gif = new Image()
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
