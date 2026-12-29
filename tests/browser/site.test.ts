import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import type { Locator, Page } from 'playwright-core'
import { readWorks } from '../../scripts/read-works.ts'
import { DESKTOP, PAGES, PHONE, cachedOrigin, open, origin, shut } from './browser.ts'

const works = readWorks()
const newestFirst = works.toSorted((a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug)).map((w) => w.slug)
const yearsOfWork = [...new Set(works.map((w) => Number(w.date.slice(0, 4))))].sort((a, b) => b - a)
const isPrivate = works.filter((w) => w.visibility === 'private').map((w) => w.slug).sort()
const POST = '/diary/2021/04/07/learning-footprint.html'
const SIZES = [{ width: 320, height: 640 }, PHONE, { width: 768, height: 1024 }, DESKTOP]

after(shut)

const slugs = (page: Page, selector: string) => page.$$eval(selector, (all) => all.map((a) => a.getAttribute('href')!.split('/')[2]!))
const years = (page: Page) => page.$$eval('.year', (all) => all.map((y) => Number(y.id.slice(1))))

test('the first screen says what this is, shows work, and links GitHub and LinkedIn', async (t) => {
  for (const size of SIZES) await t.test(`${size.width}px`, async () => {
    const { page, close } = await open('/', { size })
    const seen = await page.evaluate(() => {
      const whole = (el: Element) => { const r = el.getBoundingClientRect(); return el.checkVisibility() && r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth }
      const part = (el: Element) => { const r = el.getBoundingClientRect(); return el.checkVisibility() && r.top < innerHeight - 60 && r.left < innerWidth }
      return {
        title: (document.querySelector('h1') as HTMLElement).innerText,
        titleShows: whole(document.querySelector('.hero-what')!),
        line: whole(document.querySelector('.hero-line')!),
        links: [...document.querySelectorAll<HTMLAnchorElement>('.hero a[href^="https:"]')].filter(whole).map((a) => a.href),
        works: [...document.querySelectorAll('.reel li .cover')].filter(part).length,
      }
    })
    assert.equal(seen.title, 'Ian Ho 的作品展')
    assert.ok(seen.titleShows)
    assert.ok(seen.line)
    assert.deepEqual(seen.links, ['https://github.com/evilryo0309', 'https://www.linkedin.com/in/evilryo0309/'])
    assert.ok(seen.works >= 1)
    await close()
  })
})

test('the marks of every highlight stand on one line of their own, under its name', async (t) => {
  for (const size of SIZES) for (const lang of ['zh', 'en']) await t.test(`${size.width}px ${lang}`, async () => {
    const { page, close } = await open('/', { size, before: lang === 'en' ? () => localStorage.setItem('lang', 'en') : undefined })
    const wrong = await page.$$eval('.reel li', (all) => all.flatMap((li) => {
      const name = li.querySelector('.reel-name')!.getBoundingClientRect()
      const tops = [...li.querySelectorAll('.mark')].filter((m) => m.checkVisibility()).map((m) => m.getBoundingClientRect().top)
      return tops.every((top) => top >= name.bottom && top === tops[0]) ? [] : [`${li.textContent!.trim().slice(0, 30)}: name ends at ${name.bottom}, marks at ${tops}`]
    }))
    assert.deepEqual(wrong, [])
    await close()
  })
})

test('the line under each written piece is no wider than the notes on a work page', async () => {
  const { page, close } = await open('/')
  const widths = { notes: [] as number[], written: [] as number[] }
  for (const { slug } of works) {
    await page.goto(`${origin}/work/${slug}/`)
    for (const [key, selector] of [['notes', '.work-notes li'], ['written', '.written li p']] as const) {
      widths[key].push(...await page.$$eval(selector, (all) => all.map((el) => Math.round(el.getBoundingClientRect().width))))
    }
  }
  assert.ok(widths.written.length)
  assert.ok(Math.max(...widths.written) <= Math.max(...widths.notes), `${Math.max(...widths.written)}px against ${Math.max(...widths.notes)}px`)
  await close()
})

test('the first highlight shows its whole name on the first screen', async (t) => {
  for (const size of [...SIZES, { width: 375, height: 667 }, { width: 414, height: 736 }]) for (const lang of ['zh', 'en']) await t.test(`${size.width}px ${lang}`, async () => {
    const { page, close } = await open('/', { size, before: lang === 'en' ? () => localStorage.setItem('lang', 'en') : undefined })
    const bottom = await page.locator('.reel-name').first().evaluate((name) => name.getBoundingClientRect().bottom)
    assert.ok(bottom <= size.height, `ends at ${bottom} on a screen ${size.height} high`)
    await close()
  })
})

test('every write-up is one step from the first page, right after the highlights, and from the list', async (t) => {
  const written = PAGES.filter((p) => /^\/(articles|cases)\//.test(p)).sort()
  for (const size of SIZES) for (const [path, before] of [['/', '.reel'], ['/all/', '.all-year']] as const) await t.test(`${path} at ${size.width}px`, async () => {
    const { page, close } = await open(path, { size })
    assert.deepEqual(await page.$$eval('.pieces a', (all) => all.map((a) => a.getAttribute('href')!).sort()), written)
    const { gap, first } = await page.evaluate((before) => {
      const above = [...document.querySelectorAll(before)].at(-1)!.getBoundingClientRect().bottom
      const { top } = document.querySelector('.pieces')!.getBoundingClientRect()
      return { gap: top - above, first: (document.querySelector('.card')?.getBoundingClientRect().top ?? Infinity) > top }
    }, before)
    assert.ok(gap > 0 && gap < size.height / 2, `${gap}px below ${before}`)
    assert.ok(first, 'the write-ups stand before the first card of the timeline')
    await page.locator('.pieces a').first().click()
    await page.waitForURL((url) => written.includes(url.pathname))
    await close()
  })
})

test('the timeline shows every work, newest first, and turns round both ways', async (t) => {
  for (const [how, size] of [['click', DESKTOP], ['tap', PHONE], ['keyboard', DESKTOP]] as const) await t.test(how, async () => {
    const { page, errors, close } = await open('/', { size })
    const press = async (order: string) => {
      const button = page.locator(`.journey-head [data-order-to="${order}"]`)
      if (how === 'keyboard') { await button.focus(); await page.keyboard.press('Enter') }
      else if (how === 'tap') await button.tap()
      else await button.click()
    }
    assert.deepEqual(await slugs(page, '.card-link'), newestFirst)
    assert.deepEqual(await years(page), yearsOfWork)

    await press('old')
    assert.deepEqual(await slugs(page, '.card-link'), newestFirst.toReversed())
    assert.equal(await page.locator('.journey-head [data-order-to="old"]').getAttribute('aria-pressed'), 'true')
    assert.equal(new URL(page.url()).search, '?from=2014')

    await press('new')
    assert.deepEqual(await slugs(page, '.card-link'), newestFirst)
    assert.equal(new URL(page.url()).search, '')
    assert.deepEqual(errors, [])
    await close()
  })
})

test('the button at the end of the walk starts it again from the other end', async () => {
  const { page, close } = await open('/')
  await page.locator('.end [data-order-to="old"]').click()
  assert.equal((await years(page))[0], yearsOfWork.at(-1))
  assert.equal(await page.evaluate(() => document.activeElement!.closest('.journey-head') !== null), true)
  await close()
})

test('the last work stays at full strength when the walk ends', async (t) => {
  for (const size of SIZES) for (const order of ['new', 'old']) await t.test(`${size.width}px, ${order} first`, async () => {
    const { page, close } = await open(order === 'old' ? '/?from=2014' : '/', { size })
    const card = page.locator('.card').last()
    await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }))
    await page.waitForTimeout(200)
    const { seen, opacity } = await card.evaluate((card) => {
      let opacity = 1
      for (let el: Element | null = card; el; el = el.parentElement) opacity *= Number(getComputedStyle(el).opacity)
      return { seen: card.getBoundingClientRect().bottom > 0, opacity }
    })
    assert.ok(seen)
    assert.equal(opacity, 1)
    await close()
  })
})

test('the switch turns every page to English and back, and remembers', async (t) => {
  const { page, close } = await open('/')
  const han = () => page.evaluate(() => {
    document.querySelectorAll('pre').forEach((code) => code.remove())
    return document.body.innerText.match(/\p{Script=Han}+/gu) ?? []
  })
  const button = page.locator('[data-toggle="lang"]')
  for (const path of PAGES.filter((p) => p !== POST)) await t.test(path, async () => {
    await page.goto(new URL(path, page.url()).href)
    assert.equal(await page.getAttribute('html', 'lang'), 'zh-Hant')
    const title = await page.title()
    const shown = (await han()).length
    assert.ok(shown > 5)
    await button.click()
    assert.equal(await page.getAttribute('html', 'lang'), 'en')
    assert.notEqual(await page.title(), title)
    assert.deepEqual([...new Set(await han())], ['中文'], 'only the switch back is in Chinese')
    await page.reload()
    assert.equal(await page.getAttribute('html', 'lang'), 'en')
    await button.click()
    assert.equal((await han()).length, shown)
    assert.equal(await page.title(), title)
  })
  await close()
})

test('every private work says so on its card, its row and its page, and links no repo', async (t) => {
  for (const [lang, word] of [['zh', '私有'], ['en', 'Private']] as const) await t.test(lang, async () => {
    const { page, close } = await open('/', { before: lang === 'en' ? () => localStorage.setItem('lang', 'en') : undefined })
    const marked = (row: string) => page.$$eval(row, (all, word) => all
      .filter((el) => [...el.querySelectorAll<HTMLElement>('[data-visibility="private"]')].some((m) => m.checkVisibility() && m.innerText === word))
      .map((el) => el.querySelector('a[href^="/work/"]')!.getAttribute('href')!.split('/')[2]!).sort(), word)
    assert.deepEqual(await marked('.card'), isPrivate)
    await page.goto(new URL('/all/', page.url()).href)
    assert.deepEqual(await marked('.all-list li'), isPrivate)
    for (const slug of isPrivate) {
      await page.goto(new URL(`/work/${slug}/`, page.url()).href)
      assert.equal(await page.locator('.work-when [data-visibility="private"]').innerText(), word, slug)
      assert.deepEqual(await page.$$eval('a[href*="github.com"]', (all) => [...new Set(all.map((a) => a.getAttribute('href')))]), ['https://github.com/evilryo0309'], slug)
    }
    await close()
  })
})

for (const size of SIZES) test(`at ${size.width}px no page scrolls sideways, cuts a name or a picture, or logs an error`, async (t) => {
  for (const path of PAGES) await t.test(path, async () => {
    const { page, errors, close } = await open(path, { size })
    for (const lang of ['zh', 'en']) {
      if (lang === 'en') await page.locator('[data-toggle="lang"]').click()
      const wrong = await page.evaluate(() => {
        const found: string[] = []
        const say = (what: string, el: Element) => found.push(`${what}: ${(el as HTMLElement).innerText?.trim().slice(0, 40) || el.className}`)
        const inner = document.documentElement.clientWidth
        if (document.documentElement.scrollWidth > inner) found.push(`page is ${document.documentElement.scrollWidth} wide`)
        for (const el of document.querySelectorAll('h1, h2, h3, h3 *, .bar a, .bar button, .all-list a, .hero-line span, .reel-name, .say, .meta')) {
          if (!el.checkVisibility() || el.closest('.reel') || el.classList.contains('year-title')) continue
          const r = el.getBoundingClientRect()
          if (r.width && (r.left < -0.5 || r.right > inner + 0.5)) say('past the edge', el)
          if (getComputedStyle(el).overflowX !== 'visible' && el.scrollWidth > el.clientWidth + 1) say('cut', el)
        }
        for (const el of document.querySelectorAll<HTMLElement>('.bar a, .bar button')) {
          if (el.checkVisibility() && el.offsetHeight > 46) say('more than one line in the header', el)
        }
        for (const img of document.querySelectorAll<HTMLImageElement>('.screen, .shots img')) {
          if (!img.checkVisibility()) continue
          const r = img.getBoundingClientRect()
          const shown = img.offsetWidth / img.offsetHeight
          const own = Number(img.getAttribute('width')) / Number(img.getAttribute('height'))
          if (Math.abs(shown / own - 1) > 0.02) say(`shown at ${shown.toFixed(2)}, made at ${own.toFixed(2)}`, img)
          const box = img.closest('.cover')?.getBoundingClientRect()
          if (box && (r.left < box.left - 0.5 || r.right > box.right + 0.5 || r.top < box.top - 0.5 || r.bottom > box.bottom + 0.5)) say('picture cut by its cover', img)
        }
        return found
      })
      assert.deepEqual(wrong, [], lang)
    }
    assert.deepEqual(errors, [])
    await close()
  })
})

/** Says whether the page came in with its animation. The first frame, and so the reveal, can come after the load event. */
const watchTurn = () => {
  const turned = () => new Promise<boolean>((done) => addEventListener('pagereveal', (e) => {
    const { viewTransition } = e as Event & { viewTransition: { finished: Promise<void> } | null }
    let moved = false
    let over = !viewTransition
    viewTransition?.finished.then(() => { over = true })
    const look = () => {
      moved ||= document.getAnimations().some((a) => (a.effect as KeyframeEffect).pseudoElement?.startsWith('::view-transition'))
      if (over) done(moved)
      else requestAnimationFrame(look)
    }
    look()
  }, { once: true }))
  Object.assign(window, { turned: turned() })
  addEventListener('pageshow', (e) => { if (e.persisted) Object.assign(window, { turned: turned() }) })
}
const turnedWithMotion = (page: Page) => page.evaluate(() => (window as unknown as { turned: Promise<boolean> }).turned)

const WALK = ['.card-link[href="/work/ledgerly/"]', '.beside a', '.bar .name', '.reel a', '.bar a[href="/all/"]', '.all-list a[href="/work/iae/"]', '.beside a']
async function followLinks(page: Page, size: typeof PHONE) {
  const moved: string[] = []
  const still: string[] = []
  for (const link of WALK) {
    const target = page.locator(link).first()
    const path = await target.getAttribute('href')
    await (size === PHONE ? target.tap() : target.click())
    await page.waitForURL(new URL(path!, page.url()).href)
    ;(await turnedWithMotion(page) ? moved : still).push(`${link} to ${path}`)
  }
  return { moved, still }
}

for (const [how, from] of [['nothing cached', origin], ['files cached', cachedOrigin]] as const) {
  test(`every link followed turns the page with its animation and logs no error, with ${how}`, async (t) => {
    for (const size of [DESKTOP, PHONE]) await t.test(`${size.width}px`, async () => {
      const { page, errors, close } = await open('/', { size, from, before: watchTurn })
      assert.deepEqual((await followLinks(page, size)).still, [])
      assert.deepEqual(errors, [])
      await close()
    })
  })

  test(`with motion paused, a link followed turns the page at once and logs no error, with ${how}`, async (t) => {
    for (const size of [DESKTOP, PHONE]) await t.test(`${size.width}px`, async () => {
      const { page, errors, close } = await open('/', { size, from, before: watchTurn })
      await page.locator('[data-toggle="motion"]').click()
      const { moved } = await followLinks(page, size)
      assert.deepEqual({ moved, errors }, { moved: [], errors: [] })
      await close()
    })
  })
}

test('going back shows the page with the motion and language chosen since', async () => {
  const { page, errors, close } = await open('/', { before: watchTurn })
  const { origin: home } = new URL(page.url())
  const now = () => page.evaluate(() => ({ motion: document.documentElement.dataset.motion, lang: document.documentElement.lang, title: document.title }))
  await page.locator('.bar a[href="/all/"]').click()
  await page.waitForURL(`${home}/all/`)
  await turnedWithMotion(page)
  await page.locator('[data-toggle="motion"]').click()
  await page.locator('[data-toggle="lang"]').click()
  await page.evaluate(() => history.back())
  await page.waitForURL(`${home}/`, { waitUntil: 'commit' })
  assert.equal(await turnedWithMotion(page), false)
  const { title, ...chosen } = await now()
  assert.deepEqual(chosen, { motion: 'off', lang: 'en' })
  assert.doesNotMatch(title, /作品/)
  assert.deepEqual(await running(page), [])
  assert.deepEqual(errors, [])
  await close()
})

/** Stands in for a game from the demos repo. Like Unity's loader, it calls any rejection no code caught its own failure. */
const GAME = `<!doctype html><title>loading</title><script>
  addEventListener('unhandledrejection', (e) => { document.title = 'cannot open: ' + e.reason })
  addEventListener('load', () => setTimeout(() => { if (document.title === 'loading') document.title = 'open' }, 300))
</script><p>game`

test('a game opens from its work page each time the same visitor follows the link', async (t) => {
  const withGames = works.filter((w) => JSON.stringify(w).includes('/demos/')).map((w) => w.slug)
  for (const size of [DESKTOP, PHONE]) await t.test(`${size.width}px`, async () => {
    const { page, errors, close } = await open('/', { size, from: cachedOrigin })
    await page.route('**/demos/*/', (route) => route.fulfill({ contentType: 'text/html', body: GAME }))
    const seen: string[] = []
    for (const slug of withGames) {
      const work = `${cachedOrigin}/work/${slug}/`
      await page.goto(work)
      const links = page.locator('main a[href^="/demos/"]:visible')
      const games = new Set(await links.evaluateAll((all) => all.map((a) => a.getAttribute('href')!)))
      for (const game of games) for (const visit of ['first', 'second']) {
        await page.goto(work)
        const link = page.locator(`main a[href="${game}"]:visible`).first()
        await (size === PHONE ? link.tap() : link.click())
        await page.waitForURL(cachedOrigin + game)
        await page.waitForFunction(() => document.title !== 'loading')
        seen.push(`${game} ${visit}: ${await page.title()}`)
      }
    }
    assert.ok(seen.length)
    assert.deepEqual(seen.filter((s) => !s.endsWith(': open')), [])
    assert.deepEqual(errors, [])
    await close()
  })
})

test('the result page of Three Shops opens from its work page and logs no error', async (t) => {
  for (const size of [DESKTOP, PHONE]) await t.test(`${size.width}px`, async () => {
    const { page, errors, close } = await open('/work/three-shops/', { size })
    await page.route('**/three-shops/', (route) => new URL(route.request().url()).pathname === '/three-shops/' ? route.fulfill({ contentType: 'text/html', body: `${GAME}<link rel="icon" href="data:,">` }) : route.continue())
    await page.locator('.work-say a[href="/three-shops/"]:visible').click()
    await page.waitForURL(`${origin}/three-shops/`)
    await page.waitForFunction(() => document.title !== 'loading')
    assert.deepEqual({ title: await page.title(), errors }, { title: 'open', errors: [] })
    await close()
  })
})

test('the title and the start of the text show on every detail page without scrolling', async (t) => {
  for (const size of [DESKTOP, PHONE]) await t.test(`${size.width}px`, async () => {
    const { page, close } = await open('/', { size })
    for (const { slug } of works) {
      await page.goto(new URL(`/work/${slug}/`, page.url()).href)
      const { title, text } = await page.evaluate(() => ({
        title: document.querySelector('h1')!.getBoundingClientRect().bottom,
        text: [...document.querySelectorAll('.work-say .t')].find((e) => e.checkVisibility())!.getClientRects()[0]!.bottom,
      }))
      assert.ok(title < size.height && text < size.height, `${slug}: title ends at ${title}, text starts by ${text}`)
    }
    await close()
  })
})

const landing = (page: Page, year: string) => page.evaluate((year) => ({
  bar: document.querySelector('.bar')!.getBoundingClientRect().bottom,
  first: Math.min(...[...document.querySelectorAll(`${year} .cover, ${year} h3`)].map((e) => e.getBoundingClientRect().top)),
}), year)

test('a jump to a year lands its first title below an opaque header', async (t) => {
  for (const size of [DESKTOP, PHONE]) await t.test(`${size.width}px`, async () => {
    const { page, close } = await open('/', { size, reduced: true })
    const solid = await page.$eval('.bar', (b) => { const c = getComputedStyle(b); return c.opacity === '1' && !/\/|rgba|transparent/.test(c.backgroundColor) })
    assert.ok(solid)
    const targets = await page.$$eval('[data-years] a', (all) => all.map((a) => a.getAttribute('href')!))
    for (const href of targets) {
      await page.evaluate((href) => { location.hash = ''; location.hash = href }, href)
      await page.waitForTimeout(50)
      const { bar, first } = await landing(page, href)
      assert.ok(first >= bar, `${href} lands at ${first}, under a header that ends at ${bar}`)
    }
    await close()
  })
})

test('an address that names a year opens at that year in either order, and keeps the year', async (t) => {
  for (const size of [DESKTOP, PHONE]) for (const path of ['/#y2018', '/?from=2014#y2018']) await t.test(`${path} at ${size.width}px`, async () => {
    const { page, close } = await open(path, { size, reduced: true })
    await page.waitForTimeout(300)
    const { bar, first } = await landing(page, '#y2018')
    assert.ok(first >= bar && first < size.height / 2, `2018 starts at ${first} on a screen ${size.height} high`)
    assert.equal(page.url(), origin + path)
    await close()
  })
})

test('the year on the screen is the one year link that a screen reader hears as current', async () => {
  const { page, close } = await open('/', { reduced: true })
  for (const year of ['2018', '2014']) {
    await page.$eval(`[data-years] [data-year="${year}"]`, (a) => (a as HTMLElement).click())
    await page.waitForFunction((year) => document.querySelector('[data-now-year]')!.textContent === year, year)
    assert.deepEqual(await page.locator('[data-years] a[aria-current="true"]').allTextContents(), [year])
  }
  await close()
})

const watchCanvases = () => {
  const drawn: { where: string; seen: boolean }[] = []
  Object.assign(window, { drawn })
  const real = CanvasRenderingContext2D.prototype.setTransform
  CanvasRenderingContext2D.prototype.setTransform = function (this: CanvasRenderingContext2D, ...args: unknown[]) {
    const r = this.canvas.getBoundingClientRect()
    drawn.push({ where: this.canvas.dataset.scene ?? this.canvas.className, seen: r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth })
    return Reflect.apply(real, this, args)
  }
}
const drawnDuring = (page: Page, ms: number) => page.evaluate(async (ms) => {
  const { drawn } = window as unknown as { drawn: { where: string; seen: boolean }[] }
  drawn.length = 0
  await new Promise((done) => setTimeout(done, ms))
  return drawn
}, ms)
const running = (page: Page) => page.evaluate(() => document.getAnimations()
  .filter((a) => a.playState === 'running' && a.timeline instanceof DocumentTimeline)
  .map((a) => (a.effect as KeyframeEffect).target!)
  .map((el) => ({ what: el.className, seen: el.getBoundingClientRect().bottom > 0 && el.getBoundingClientRect().top < innerHeight })))

const toDrawnCover = (page: Page, at: number) =>
  page.evaluate((at) => [...document.querySelectorAll('.card:has([data-scene])')].at(at)!.scrollIntoView({ behavior: 'instant', block: 'center' }), at)

test('covers on the screen play, and nothing off the screen does', async (t) => {
  for (const size of [DESKTOP, PHONE]) await t.test(`${size.width}px`, async () => {
    const { page, close } = await open('/', { size, before: watchCanvases })
    for (const at of [0, -1]) {
      await toDrawnCover(page, at)
      await page.waitForTimeout(1200)
      const drawn = await drawnDuring(page, 800)
      assert.ok(drawn.length > 5, `${at < 0 ? 'last' : 'first'} drawn cover: something plays`)
      assert.deepEqual(drawn.filter((d) => !d.seen), [])
      assert.deepEqual((await running(page)).filter((a) => !a.seen), [])
    }
    await close()
  })
})

/** A card tilts and slides as it scrolls, so one scroll does not land its pictures where it aimed. This scrolls again by what is left. */
const justOff = async (cover: Locator, side: 'below' | 'above') => {
  for (let left = Infinity, tries = 0; Math.abs(left) > 1 && tries < 8; tries++) {
    left = await cover.evaluate(async (card, side) => {
      const r = card.querySelector('.float')!.getBoundingClientRect()
      const clear = Math.max(8, r.height * 0.05)
      const left = side === 'below' ? r.top - innerHeight - clear : r.bottom + clear
      scrollBy({ top: left, behavior: 'instant' })
      await new Promise(requestAnimationFrame)
      await new Promise(requestAnimationFrame)
      return left
    }, side)
  }
}

test('the pictures in a cover float only while they are on the screen', async (t) => {
  for (const size of [DESKTOP, PHONE]) await t.test(`${size.width}px`, async () => {
    const { page, close } = await open('/', { size })
    const covers = await page.locator('.journey .card:has(.float)').all()
    assert.ok(covers.length > 0)
    for (const cover of covers) {
      const name = await cover.locator('.card-link').getAttribute('href')
      for (const side of ['below', 'above'] as const) {
        await justOff(cover, side)
        await page.waitForTimeout(300)
        const inside = await cover.evaluate((card) => [...card.querySelectorAll('.float')].map((el) => el.getBoundingClientRect()).filter((r) => r.bottom > 0 && r.top < innerHeight).map((r) => Math.round(Math.min(r.bottom, innerHeight - r.top))))
        const atEnd = await page.evaluate(() => scrollY + innerHeight >= document.documentElement.scrollHeight - 1)
        if (!(side === 'above' && atEnd && cover === covers.at(-1))) assert.deepEqual(inside, [], `${name}: the scroll left its pictures on the screen by this many px, not just ${side} it`)
        assert.deepEqual((await running(page)).filter((a) => !a.seen), [], `${name}: its pictures are just ${side} the screen`)
      }
      await cover.evaluate((card) => card.scrollIntoView({ behavior: 'instant', block: 'center' }))
      await page.waitForTimeout(300)
      assert.ok((await running(page)).some((a) => a.what.split(' ').includes('float') && a.seen), `${name}: its pictures float in the middle of the screen`)
    }
    await close()
  })
})

test('with reduced motion nothing moves and everything shows', async (t) => {
  for (const size of [DESKTOP, PHONE]) await t.test(`${size.width}px`, async () => {
    const { page, close } = await open('/', { size, reduced: true, before: watchCanvases })
    for (const at of ['.hero', ...yearsOfWork.map((y) => `#y${y}`)]) {
      await page.evaluate((at) => document.querySelector(at)!.scrollIntoView({ behavior: 'instant' }), at)
      await page.waitForTimeout(300)
      assert.deepEqual(await drawnDuring(page, 500), [], at)
      assert.deepEqual(await page.evaluate(() => document.getAnimations().length), 0, at)
    }
    const faint = await page.$$eval('.card, .card h3, .cover, .screen, .poster, .say, .meta', (all) => all.filter((el) => !el.closest('.t:not(:lang(zh))')).filter((el) => {
      for (let e: Element | null = el; e; e = e.parentElement) if (Number(getComputedStyle(e).opacity) < 1) return true
      return !el.checkVisibility({ visibilityProperty: true })
    }).map((el) => el.className))
    assert.deepEqual(faint, [])
    await close()
  })
})

test('the pause button stops the covers', async () => {
  const { page, close } = await open('/', { before: watchCanvases })
  await toDrawnCover(page, 0)
  await page.locator('[data-toggle="motion"]').click()
  await page.waitForTimeout(300)
  assert.deepEqual(await drawnDuring(page, 500), [])
  assert.deepEqual((await running(page)), [])
  await close()
})

test('the home page weighs less than 3 MB on a phone before the first scroll', async () => {
  const { page, close } = await open('/', { size: PHONE, until: 'networkidle' })
  const bytes = await page.evaluate(() => performance.getEntries().reduce((sum, e) => sum + ((e as PerformanceResourceTiming).transferSize ?? 0), 0))
  assert.ok(bytes > 50_000 && bytes < 3_000_000, `${bytes} bytes`)
  await close()
})

test('a chart tells its lines apart without colour and names a log axis', async (t) => {
  const read = (page: Page) => page.$$eval('.chart', (charts) => charts.filter((chart) => chart.checkVisibility()).map((chart) => {
    const dashes = (line: string) => [...new Set([...chart.querySelectorAll(`g.${line} path:not([class])`)].map((path) => getComputedStyle(path).strokeDasharray))].join()
    const keys = [...chart.querySelectorAll('.chart-key span')]
    const ticks = [...chart.querySelector('.chart-x')!.querySelectorAll('span')].map((tick) => ({ at: parseFloat(tick.style.left) / 100, value: Number(tick.textContent!.replace(',', '')) }))
    const first = ticks[0]!.value, span = ticks.at(-1)!.value - first
    return {
      lines: keys.map((key) => dashes(key.className)),
      keys: keys.map((key) => getComputedStyle(key, '::before').backgroundImage !== 'none'),
      even: ticks.every((tick) => Math.abs(tick.at - (tick.value - first) / span) < 0.02),
      caption: chart.querySelector('figcaption')!.textContent!,
    }
  }))
  for (const path of PAGES.filter((p) => p.startsWith('/articles/') || p.startsWith('/cases/'))) for (const [lang, log] of [['zh', /橫軸[^。]*對數刻度/], ['en', /Across:[^.]*log scale/]] as const) await t.test(`${path} ${lang}`, async () => {
    const { page, close } = await open(path, { before: lang === 'en' ? () => localStorage.setItem('lang', 'en') : undefined })
    for (const chart of await read(page)) {
      assert.equal(new Set(chart.lines).size, chart.lines.length, `lines drawn alike: ${chart.lines.join(' | ')}`)
      assert.deepEqual(chart.keys, chart.lines.map((dash) => dash !== 'none'), 'the key shows each line as it is drawn')
      if (!chart.even) assert.match(chart.caption, log)
    }
    await close()
  })
})

test('the 2021 post opens at its old address with its text as it was', async () => {
  const { page, close } = await open(POST)
  const text = await page.locator('article').innerText()
  assert.match(text, /Learning Footprint - 學習足跡/)
  assert.match(text, /2021 年寫的，原文照放。/)
  assert.equal(await page.locator('article time').getAttribute('datetime').then((d) => d!.slice(0, 10)), '2021-04-07')
  await close()
})
