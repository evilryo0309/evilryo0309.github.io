import { keepPlace } from './place.ts'
import { save, saved } from './storage.ts'

const root = document.documentElement
const listeners = new Set<() => void>()
export const motionOn = () => root.dataset.motion === 'on'
export const onMotion = (fn: () => void) => { listeners.add(fn) }

function speak(lang: 'zh' | 'en') {
  root.dataset.lang = lang
  root.lang = lang === 'en' ? 'en' : 'zh-Hant'
  document.title = lang === 'en' ? root.dataset.titleEn! : root.dataset.titleZh!
  for (const meta of document.querySelectorAll<HTMLMetaElement>('meta[data-zh]')) meta.content = meta.dataset[lang]!
  for (const img of document.querySelectorAll<HTMLImageElement>('img[data-alt-en]')) {
    img.dataset.altZh ??= img.alt
    img.alt = lang === 'en' ? img.dataset.altEn! : img.dataset.altZh
  }
}

export function startSwitches() {
  const move = (motion: string) => {
    root.dataset.motion = motion
    listeners.forEach((fn) => fn())
  }
  document.querySelector('[data-toggle="motion"]')?.addEventListener('click', () => {
    move(motionOn() ? 'off' : 'on')
    save('localStorage', 'motion', root.dataset.motion!)
  })
  document.querySelector('[data-toggle="lang"]')?.addEventListener('click', () => {
    keepPlace(() => speak(root.dataset.lang === 'en' ? 'zh' : 'en'))
    save('localStorage', 'lang', root.dataset.lang!)
    const here = new URL(location.href)
    here.searchParams.delete('lang')
    history.replaceState(history.state, '', here)
  })
  speak(root.dataset.lang === 'en' ? 'en' : 'zh')
  // The Back button can restore the page as it was left, before a choice made on a later page.
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return
    move(saved('localStorage', 'motion') ?? root.dataset.motion!)
    speak((saved('localStorage', 'lang') ?? root.dataset.lang) === 'en' ? 'en' : 'zh')
  })
}
