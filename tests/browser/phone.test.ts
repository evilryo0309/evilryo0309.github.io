import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import type { Page } from 'playwright-core'
import { DESKTOP, PAGES, PHONE, open, origin, shut } from './browser.ts'

const SMALL = { width: 360, height: 740 }
const LARGE = { width: 430, height: 932 }
const SIDEWAYS = { width: 844, height: 390 }
const LARGE_SIDEWAYS = [{ width: 874, height: 402 }, { width: 915, height: 412 }, { width: 932, height: 430 }]
const UPRIGHT = [SMALL, PHONE, LARGE]
const WORKS = PAGES.filter((p) => p.startsWith('/work/'))
const ARTICLES = PAGES.filter((p) => /^\/(articles|cases)\//.test(p))

after(shut)

interface Line { text: string; middle: number; left: number }
declare const seen: (selector: string) => HTMLElement[]
declare const linesOf: (el: Element) => Line[]
declare const says: (el: Element) => string

/** Tools for the checks that run in the page. */
const tools = () => {
  const shows = (el: Element) => el.checkVisibility({ visibilityProperty: true }) && el.getClientRects().length > 0
  Object.assign(window, {
    seen: (selector: string) => [...document.querySelectorAll(selector)].filter(shows),
    says: (el: HTMLElement) => el.innerText.trim().replace(/\s+/g, ' ').slice(0, 40),
    linesOf: (el: Element) => {
      const lines: Line[] = []
      const range = document.createRange()
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
      for (let node = walk.nextNode() as Text | null; node; node = walk.nextNode() as Text | null) {
        if (!shows(node.parentElement!)) continue
        for (let i = 0; i < node.data.length; i++) {
          range.setStart(node, i)
          range.setEnd(node, i + 1)
          const box = [...range.getClientRects()].at(-1)
          if (!box?.height) continue
          const middle = box.top + box.height / 2
          const line = lines.at(-1)
          if (line && Math.abs(line.middle - middle) < box.height * 0.45) line.text += node.data[i]
          else if (node.data[i]!.trim()) lines.push({ text: node.data[i]!, middle, left: box.left })
        }
      }
      return lines
    },
  })
}

interface Sweep { sizes: { width: number; height: number }[]; paths: string[]; langs?: string[] }
/** Opens each page at each size in each language and gathers what the check finds wrong there. */
async function sweep({ sizes, paths, langs = ['zh', 'en'] }: Sweep, check: () => string[]) {
  const wrong: string[] = []
  for (const size of sizes) {
    const { page, close } = await open('/404.html', { size, phone: true, reduced: true, before: tools })
    for (const path of paths) for (const lang of langs) {
      await page.goto(`${origin}${path}?lang=${lang}`)
      await page.evaluate(() => document.fonts.ready)
      wrong.push(...(await page.evaluate(check)).map((w) => `${path} ${lang} ${size.width}px: ${w}`))
    }
    await close()
  }
  return wrong
}

test('code keeps its line breaks, is 14px or more, and starts where the text starts', async () => {
  const wrong = await sweep({ sizes: [SMALL, SIDEWAYS], paths: [...WORKS, ...ARTICLES] }, () => seen('pre').flatMap((pre) => {
    const written = pre.textContent!.split('\n').filter((line) => line.trim())
    const drawn = linesOf(pre)
    const { left, right } = pre.getBoundingClientRect()
    const starts = left + parseFloat(getComputedStyle(pre).paddingLeft)
    const text = pre.previousElementSibling!.getBoundingClientRect().left
    const found: string[] = []
    if (drawn.length !== written.length) found.push(`${written.length} lines drawn as ${drawn.length}`)
    if (parseFloat(getComputedStyle(pre).fontSize) < 14) found.push(`${getComputedStyle(pre).fontSize} type`)
    if (Math.min(Math.abs(starts - text), Math.abs(left - text)) > 1) found.push(`code starts at ${starts}, text at ${text}`)
    if (left <= 0 && right < document.documentElement.clientWidth - 1) found.push(`only its left side touches the edge`)
    if (pre.scrollWidth > pre.clientWidth && pre.tabIndex !== 0) found.push('a keyboard cannot scroll it')
    return found
  }))
  assert.deepEqual(wrong, [])
})

test('held sideways, every picture fits under the header', async () => {
  const wrong = await sweep({ sizes: [SIDEWAYS], paths: ['/', ...WORKS], langs: ['zh'] }, () => {
    const free = innerHeight - document.querySelector<HTMLElement>('.bar')!.offsetHeight
    return seen('.journey .cover, .work-cover .cover, .shots img, .clip-frame').filter((p) => p.offsetHeight > free).map((p) => `${p.className || 'screenshot'} is ${p.offsetHeight} high, with ${free} free`)
  })
  assert.deepEqual(wrong, [])
})

test('links and buttons that stand alone are 44px high and wide, and links in a sentence 24px high', async () => {
  const wrong = await sweep({ sizes: [SMALL, PHONE], paths: PAGES }, () => seen('a, button').filter((a) => !a.matches('.skip')).flatMap((a) => {
    // A narrow picture on a cover may be small only when the same picture has its own, larger link further down.
    const again = a.matches('.float') && seen('main a').some((b) => !b.matches('.float') && b.getAttribute('href') === a.getAttribute('href') && b.getBoundingClientRect().width >= 44)
    if (again) return []
    const around = a.closest('p, li, dd, figcaption')
    const inSentence = getComputedStyle(a).display === 'inline' && !!around && around.textContent!.trim().length > a.textContent!.trim().length + 4
      && !a.closest('.written, .end-links, .hero-links, .tile, .gallery nav')
    const boxes = [a, ...a.querySelectorAll('*')].flatMap((el) => [...el.getClientRects()]).filter((r) => r.width)
    const width = Math.max(...boxes.map((r) => r.right)) - Math.min(...boxes.map((r) => r.left))
    const height = inSentence ? Math.min(...[...a.getClientRects()].map((r) => r.height)) : Math.max(...boxes.map((r) => r.bottom)) - Math.min(...boxes.map((r) => r.top))
    // Eight chapters stand in one row, so those are narrower.
    const wanted = inSentence ? { width: 0, height: 24 } : { width: a.closest('.gallery nav') ? 38 : 44, height: 44 }
    return width < wanted.width - 0.5 || height < wanted.height - 0.5 ? [`${says(a)} is ${width.toFixed(0)}x${height.toFixed(0)}`] : []
  }))
  assert.deepEqual([...new Set(wrong)], [])
})

test('an English heading keeps the line height of its own rule', async (t) => {
  for (const size of [PHONE, DESKTOP]) await t.test(`${size.width}px`, async () => {
    const wrong = await sweep({ sizes: [size], paths: PAGES, langs: ['en'] }, () => seen('h1, h2, h3, .journey-head p, .end-line, .hero-line').flatMap((heading) => {
      const words = [...heading.querySelectorAll('.t')].find((t) => t.checkVisibility())
      const [rule, drawn] = [heading, words ?? heading].map((el) => parseFloat(getComputedStyle(el).lineHeight))
      return drawn! > rule! + 0.5 ? [`${says(heading)}: ${drawn} for ${rule}`] : []
    }))
    assert.deepEqual(wrong, [])
  })
})

test('in the list a name breaks only when it has no room, tags share one edge, and no row keeps an empty date', async () => {
  const wrong = await sweep({ sizes: [SMALL, PHONE], paths: ['/all/'] }, () => {
    const early = seen('.all-year li a').filter((row) => {
      const name = row.querySelector<HTMLElement>('.all-name')!
      if (linesOf(name).length < 2) return false
      const whole = Object.assign(document.createElement('span'), { textContent: name.textContent, style: 'position: absolute; white-space: nowrap' })
      name.append(whole)
      const { width } = whole.getBoundingClientRect()
      whole.remove()
      const time = row.querySelector('time')!
      const date = document.createRange()
      date.selectNodeContents(time)
      const room = row.getBoundingClientRect().right - 14 - name.getBoundingClientRect().left - (time.textContent!.trim() ? date.getBoundingClientRect().width + 16 : 0)
      return width < room
    }).map((row) => `${says(row.querySelector('.all-name')!)} breaks with room to spare`)
    const edges = new Set(seen('.all-flag').filter((f) => f.querySelector('.mark')).map((f) => Math.round(f.querySelector('.mark')!.getBoundingClientRect().left)))
    const empty = seen('.all-year time').filter((time) => !time.textContent!.trim() && time.offsetWidth > 1)
    return [...early, ...(edges.size > 1 ? [`tags start at ${[...edges]}`] : []), ...empty.map((time) => `an empty date ${time.offsetWidth}px wide`)]
  })
  assert.deepEqual(wrong, [])
})

test('a shader tile gives its words a readable measure', async () => {
  const wrong = await sweep({ sizes: [...UPRIGHT, SIDEWAYS], paths: ['/shaders/'] }, () => {
    const narrow = seen('.tile p').filter((p) => p.offsetWidth < 190).map((p) => `${p.offsetWidth}px for ${says(p)}`)
    const tiles = seen('.tile')
    const split = tiles.filter((tile) => linesOf(tile.querySelector(':scope > a')!).length > 1)
    return [...narrow, ...(split.length > tiles.length / 3 ? [`${split.length} file names split`] : [])]
  })
  assert.deepEqual(wrong, [])
})

test('a screenshot fits under the header with an edge around it, and a narrow clip stands in the middle', async () => {
  const wrong = await sweep({ sizes: UPRIGHT, paths: WORKS, langs: ['zh'] }, () => {
    const free = innerHeight - document.querySelector<HTMLElement>('.bar')!.offsetHeight
    const off = (el: Element) => { const { left, right } = el.getBoundingClientRect(); return Math.abs(left - (document.documentElement.clientWidth - right)) > 2 }
    return [
      ...seen('.shots img, .clip-frame').filter((p) => p.offsetHeight > free).map((p) => `${p.offsetHeight} high, with ${free} free`),
      ...seen('.shots img').filter((p) => getComputedStyle(p).outlineStyle === 'none').map(() => 'a screenshot has no edge'),
      ...seen('.shots img, .clip-frame').filter(off).map((p) => `${p.offsetWidth}px wide and off the middle`),
    ]
  })
  assert.deepEqual(wrong, [])
})

test('every sentence is 16px or more', async () => {
  const wrong = await sweep({ sizes: [SMALL, PHONE], paths: PAGES }, () => seen('.hero-what p, .hero-tie, .say, .work-say, .work dd, .work dd small, figcaption, .work-when small, .plays small, .tile p, .chart > p, .chart-key, .prose p, .prose li, .prose td, .gallery p, .written p, .piece-found, .pending li, .post p').flatMap((el) => {
    const words = [...el.children].find((t) => t.matches('.t') && t.checkVisibility()) ?? el
    const size = parseFloat(getComputedStyle(words).fontSize)
    return size < 16 && says(el).length > 12 && !el.matches('.meta') ? [`${size}px: ${says(el)}`] : []
  }))
  assert.deepEqual(wrong, [])
})

test('a title in the list of write-ups has the width of its row, and a Chinese one breaks after a comma', async () => {
  const wrong = await sweep({ sizes: [...UPRIGHT, SIDEWAYS], paths: ['/', '/all/'] }, () => seen('.piece-title').flatMap((title) => {
    const row = title.closest('a')!
    const lines = linesOf(title)
    return [
      ...(title.offsetWidth < row.offsetWidth - 40 ? [`${title.offsetWidth}px of ${row.offsetWidth} for ${says(title)}`] : []),
      ...lines.slice(0, -1).filter((line) => /\p{Script=Han}/u.test(line.text) && !line.text.trim().endsWith('，')).map((line) => `breaks after ${line.text}`),
    ]
  }))
  assert.deepEqual(wrong, [])
})

test('the items of a list in an article stand apart', async () => {
  const wrong = await sweep({ sizes: [PHONE], paths: ARTICLES }, () => seen('.prose li + li')
    .filter((item) => item.getBoundingClientRect().top - item.previousElementSibling!.getBoundingClientRect().bottom < 8).map(says))
  assert.deepEqual(wrong, [])
})

test('no title or note leaves one word or two characters on its last line, and no Chinese paragraph one character', async () => {
  const wrong = await sweep({ sizes: UPRIGHT, paths: PAGES }, () => {
    const alone = (el: HTMLElement, least: number) => {
      const lines = linesOf(el)
      const last = lines.at(-1)?.text.trim() ?? ''
      if (lines.length < 2) return []
      const bad = /\p{Script=Han}/u.test(last)
        ? last.replace(/[^\p{L}\p{N}]/gu, '').length <= least
        : least === 2 && el.innerText.trim().split(/\s+/).length > 3 && !/\s/.test(last)
      return bad ? [`${lines.at(-2)!.text.slice(-14)} / ${last}`] : []
    }
    return [
      ...seen('h1, h2, .prose h3, .written a, .piece-title, .work-when small, .plays small, .journey-head p, .end-line, figcaption').flatMap((el) => alone(el, 2)),
      ...seen('.prose p, .prose li, .prose th, .say, .work-say, .work-notes li, .piece-sum, .piece-found').flatMap((el) => alone(el, 1)),
    ]
  })
  assert.deepEqual(wrong, [])
})

test('no name, address or word breaks inside', async () => {
  const wrong = await sweep({ sizes: UPRIGHT, paths: PAGES }, () => {
    const found: string[] = []
    const range = document.createRange()
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    for (let node = walk.nextNode() as Text | null; node; node = walk.nextNode() as Text | null) {
      if (!node.parentElement!.checkVisibility() || node.parentElement!.closest('script, style, pre, .skip')) continue
      for (const { 0: word, index } of node.data.matchAll(/[A-Za-z0-9]{2,}/g)) {
        const tops = [...word].map((_, i) => { range.setStart(node!, index + i); range.setEnd(node!, index + i + 1); return range.getClientRects()[0]?.top ?? NaN })
        const at = tops.findIndex((top, i) => i > 0 && top - tops[i - 1]! > 6)
        if (at > 0) found.push(`${word.slice(0, at)} | ${word.slice(at)}`)
      }
    }
    return found
  })
  assert.deepEqual(wrong, [])
})

test('the note beside a date keeps clear of the name, and an article title of its summary', async () => {
  const wrong = await sweep({ sizes: [PHONE], paths: WORKS }, () => {
    const top = (el: Element) => el.getBoundingClientRect().top
    const bottom = (el: Element) => el.getBoundingClientRect().bottom
    return [
      ...seen('.work-when small').filter((note) => top(document.querySelector('.work-name')!) - bottom(note) < 16).map((note) => `the name starts right under ${says(note)}`),
      ...seen('.written li').filter((li) => linesOf(li.querySelector('p')!)[0]!.middle - linesOf(li.querySelector('a')!).at(-1)!.middle < 38).map((li) => `the summary starts right under ${says(li)}`),
    ]
  })
  assert.deepEqual(wrong, [])
})

test('nothing stays coloured after a tap and the way back', async (t) => {
  for (const [path, link] of [['/all/', '.all-year li a'], ['/work/iae/', '.beside a'], ['/', '.end-links a']] as const) await t.test(path, async () => {
    const { page, close } = await open(path, { size: PHONE, reduced: true })
    const target = page.locator(link).first()
    const paint = () => target.evaluate((el) => [getComputedStyle(el).color, getComputedStyle(el).backgroundColor])
    const before = await paint()
    const { x, y, width, height } = await target.scrollIntoViewIfNeeded().then(() => target.boundingBox()).then((box) => box!)
    await page.touchscreen.tap(x + width / 2, y + height / 2)
    await page.waitForURL((url) => url.pathname !== path)
    await page.goBack({ waitUntil: 'commit' })
    await page.waitForFunction((path) => location.pathname === path && document.readyState === 'complete', path)
    await page.waitForTimeout(200)
    assert.deepEqual(await paint(), before)
    await close()
  })
})

test('on a large phone held sideways the years keep clear of the cards and the buttons of the big disc', async (t) => {
  for (const size of LARGE_SIDEWAYS) await t.test(`${size.width}px`, async () => {
    const { page, close } = await open('/', { size, phone: true, reduced: true })
    await page.locator('.journey .card').nth(3).evaluate((card) => card.scrollIntoView({ block: 'center', behavior: 'instant' }))
    await page.waitForFunction(() => document.querySelector('.dock.is-docked'))
    const { years, cards } = await page.evaluate(() => ({
      years: document.querySelector('.years a:last-child')!.getBoundingClientRect().right,
      cards: document.querySelector('.journey .row')!.getBoundingClientRect().left,
    }))
    assert.ok(years <= cards, `the years end at ${years}, the cards start at ${cards}`)
    assert.equal(await page.locator('.dock .order').isVisible(), false)
    await close()
  })
})

const topOf = (page: Page, selector: string, nth: number) => page.evaluate(([selector, nth]) =>
  [...document.querySelectorAll(selector)].filter((el) => el.checkVisibility())[nth]!.getBoundingClientRect().top, [selector, nth] as const)

test('the language switch keeps the reader at the same part of the page', async (t) => {
  const parts = [...ARTICLES.flatMap((path) => [[path, '.prose h2'], [path, '.prose > *']] as const), ['/', '.card h3'], ['/work/kinder-track/', '.work-notes li']] as const
  for (const size of [PHONE, DESKTOP]) for (const [path, selector] of parts) for (const lang of ['zh', 'en']) await t.test(`${path} ${selector} from ${lang} at ${size.width}px`, async () => {
    const { page, close } = await open(`${path}?lang=${lang}`, { size, reduced: true })
    const count = await page.evaluate((selector) => [...document.querySelectorAll(selector)].filter((el) => el.checkVisibility()).length, selector)
    const nth = Math.floor(count * 0.6)
    const at = await topOf(page, selector, nth)
    await page.evaluate((by) => scrollBy({ top: by, behavior: 'instant' }), at - 90)
    await page.waitForTimeout(100)
    const before = await topOf(page, selector, nth)
    await page.locator('[data-toggle="lang"]').click()
    await page.waitForTimeout(200)
    const moved = await topOf(page, selector, nth) - before
    assert.ok(Math.abs(moved) < 40, `moved by ${moved}px`)
    await close()
  })
})
