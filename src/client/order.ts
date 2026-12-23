type Order = 'new' | 'old'

const root = document.documentElement
const listeners = new Set<() => void>()
export const onOrder = (fn: () => void) => { listeners.add(fn) }

const reverse = (box: Element) => box.append(...[...box.children].reverse())

function turnRound(journey: Element) {
  const end = journey.querySelector('.end')!
  for (const year of [...journey.querySelectorAll('.year')].reverse()) {
    const rows = [...year.querySelectorAll('.row')].reverse()
    rows.forEach(reverse)
    year.append(...rows)
    end.before(year)
  }
  document.querySelectorAll('[data-years]').forEach(reverse)
}

export function startOrder() {
  const journey = document.querySelector('[data-journey]')
  if (!journey) return
  const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-order-to]')]
  const oldest = buttons.find((b) => b.dataset.oldest)?.dataset.oldest

  const set = (order: Order) => {
    if (root.dataset.order === order) return
    turnRound(journey)
    root.dataset.order = order
    for (const b of buttons) if (b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', String(b.dataset.orderTo === order))
    history.replaceState(history.state, '', order === 'old' ? `?from=${oldest}` : location.pathname)
    listeners.forEach((fn) => fn())
  }

  for (const b of buttons) b.addEventListener('click', () => {
    const order = b.dataset.orderTo as Order
    set(order)
    const head = journey.querySelector('.journey-head')!
    if (!b.checkVisibility()) head.querySelector<HTMLElement>(`[data-order-to="${order}"]`)!.focus({ preventScroll: true })
    head.scrollIntoView({ behavior: 'instant', block: 'start' })
  })
  if (new URLSearchParams(location.search).has('from')) set('old')
}
