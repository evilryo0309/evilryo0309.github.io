/** Test Exclusion: video playback. tests/browser covers which clips load, play and stop. */
import { motionOn, onMotion } from './motion.ts'

const SHARE = 0.35

export function startClips() {
  const seen = new Set<Element>()
  const clips = [...document.querySelectorAll<HTMLVideoElement>('video[data-src]')]
  const sync = (clip: HTMLVideoElement) => {
    if (!seen.has(clip) || !motionOn()) return clip.pause()
    clip.src ||= clip.dataset.src!
    // A browser may refuse, for one to save power. The still picture stays then.
    clip.play().catch(() => {})
  }
  const watch = new IntersectionObserver((entries) => {
    for (const { target, intersectionRatio } of entries) {
      if (intersectionRatio >= SHARE) seen.add(target)
      else seen.delete(target)
      sync(target as HTMLVideoElement)
    }
  }, { threshold: SHARE })
  for (const clip of clips) watch.observe(clip)
  onMotion(() => clips.forEach(sync))
}
