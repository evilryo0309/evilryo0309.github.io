/** Test Exclusion: layout and scroll. tests/browser/phone.test.ts covers where the reader ends up. */
const PARTS = 'main :is(h1, h2, h3, p, li, pre, figure, table)'
const topOf = (el: Element) => el.getBoundingClientRect().top

/** Both languages have the same parts in the same order, so the reader stays at the same one while the words change. */
export function keepPlace(change: () => void) {
  if (!scrollY) return change()
  const parts = () => [...document.querySelectorAll(PARTS)].filter((el) => el.checkVisibility())
  const line = document.querySelector('.bar')!.getBoundingClientRect().bottom
  const tops = parts().map(topOf)
  const nearest = tops.reduce((best, top, i) => (Math.abs(top - line) < Math.abs(tops[best]! - line) ? i : best), 0)
  change()
  const now = parts()[nearest]
  if (now) scrollBy({ top: topOf(now) - tops[nearest]!, behavior: 'instant' })
}
