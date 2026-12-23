import { save } from './storage.ts'

const root = document.documentElement
const listeners = new Set<() => void>()
export const motionOn = () => root.dataset.motion === 'on'
export const onMotion = (fn: () => void) => { listeners.add(fn) }

function speak(lang: 'zh' | 'en') {
  root.dataset.lang = lang
  root.lang = lang === 'en' ? 'en' : 'zh-Hant'
  document.title = lang === 'en' ? root.dataset.titleEn! : root.dataset.titleZh!
  for (const img of document.querySelectorAll<HTMLImageElement>('img[data-alt-en]')) {
    img.dataset.altZh ??= img.alt
    img.alt = lang === 'en' ? img.dataset.altEn! : img.dataset.altZh
  }
}

export function startSwitches() {
  document.querySelector('[data-toggle="motion"]')?.addEventListener('click', () => {
    root.dataset.motion = motionOn() ? 'off' : 'on'
    save('localStorage', 'motion', root.dataset.motion)
    listeners.forEach((fn) => fn())
  })
  document.querySelector('[data-toggle="lang"]')?.addEventListener('click', () => {
    speak(root.dataset.lang === 'en' ? 'zh' : 'en')
    save('localStorage', 'lang', root.dataset.lang!)
  })
  if (root.dataset.lang === 'en') speak('en')
}
