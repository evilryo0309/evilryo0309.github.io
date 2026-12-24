import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import type { Page } from 'playwright-core'
import { readWorks } from '../../scripts/read-works.ts'
import { DESKTOP, PAGES, PHONE, open, origin, shut } from './browser.ts'

const works = readWorks()
const playable = works.filter((w) => w.demo).map((w) => w.slug).sort()
const VIEWS = [DESKTOP, PHONE].flatMap((size) => (['zh', 'en'] as const).map((lang) => ({ size, lang, name: `${size.width}px ${lang}`, before: lang === 'en' ? () => localStorage.setItem('lang', 'en') : undefined })))

after(shut)

const fakeDemos = (page: Page) => page.route(/\/demos\//, (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>demo</title>' }))

test('the header has a Play link that opens the demos', async (t) => {
  for (const { size, before, lang, name } of VIEWS) await t.test(name, async () => {
    const { page, errors, close } = await open('/', { size, before })
    await fakeDemos(page)
    const link = page.locator('.bar a[href="/demos/"]')
    assert.equal(await link.innerText(), lang === 'en' ? 'Play' : '試玩')
    await link.click()
    await page.waitForURL(`${origin}/demos/`)
    assert.deepEqual(errors, [])
    await close()
  })
})

test('each work with a demo has a button under its summary that opens it in the language of the page', async (t) => {
  for (const { size, before, lang, name } of VIEWS) await t.test(name, async () => {
    const { page, errors, close } = await open('/', { size, before })
    await fakeDemos(page)
    const shown: string[] = []
    for (const { slug } of works) {
      const path = `${origin}/work/${slug}/`
      await page.goto(path)
      const buttons = page.locator('.work-say + .plays .play:visible')
      const count = await buttons.count()
      if (count) shown.push(slug)
      for (let i = 0; i < count; i++) {
        await page.goto(path)
        const box = (await buttons.nth(i).boundingBox())!
        assert.ok(box.height >= 44, `${slug}: a button ${box.height} high`)
        await buttons.nth(i).click()
        await page.waitForURL(/\/demos\/[\w-]+\//)
        assert.equal(new URL(page.url()).search, lang === 'en' && slug !== 'nonnai' ? '?lang=en' : '', slug)
      }
    }
    assert.deepEqual(shown.sort(), playable)
    assert.deepEqual(errors, [])
    await close()
  })
})

test('the home page marks each playable work on its card, and no other', async (t) => {
  for (const { size, before, lang, name } of VIEWS) await t.test(name, async () => {
    const { page, close } = await open('/', { size, before })
    const marked = await page.$$eval('.card', (all, word) => all
      .filter((card) => [...card.querySelectorAll<HTMLElement>('.mark-playable')].some((m) => m.checkVisibility() && m.innerText === word))
      .map((card) => card.querySelector('a')!.getAttribute('href')!.split('/')[2]!).sort(), lang === 'en' ? 'Playable' : '可試玩')
    assert.deepEqual(marked, playable)
    await close()
  })
})

test('a phone shows the picture of every work on the first screen', async (t) => {
  for (const { size, before, name } of VIEWS.filter((v) => v.size === PHONE)) await t.test(name, async () => {
    const { page, close } = await open('/', { size, before })
    for (const { slug } of works) {
      await page.goto(`${origin}/work/${slug}/`)
      const bottom = await page.locator('.work-cover .cover').evaluate((c) => c.getBoundingClientRect().bottom)
      assert.ok(bottom <= size.height, `${slug}: its picture ends at ${bottom}`)
    }
    await close()
  })
})

test('a phone shows the Play button of every playable work on the first screen, above the text', async (t) => {
  for (const { size, before, name } of VIEWS.filter((v) => v.size === PHONE)) await t.test(name, async () => {
    const { page, close } = await open('/', { size, before })
    const late: string[] = []
    for (const slug of playable) {
      await page.goto(`${origin}/work/${slug}/`)
      const button = (await page.locator('.play:visible').first().boundingBox())!
      const text = (await page.locator('.work-say').boundingBox())!
      if (button.y + button.height > Math.min(size.height, text.y)) late.push(`${slug}: the button ends at ${Math.round(button.y + button.height)}, the text starts at ${Math.round(text.y)}`)
    }
    assert.deepEqual(late, [])
    await close()
  })
})

test('at every point of the timeline the year is that of a work on the screen', async (t) => {
  for (const { size, name } of VIEWS.filter((v) => v.lang === 'zh')) for (const path of ['/', '/?from=2014']) await t.test(`${name} ${path}`, async () => {
    const { page, close } = await open(path, { size, reduced: true })
    const wrong = await page.evaluate(async () => {
      const wrong: string[] = []
      const frame = () => new Promise(requestAnimationFrame)
      const cards = [...document.querySelectorAll<HTMLElement>('.card')]
      const last = cards.at(-1)!.getBoundingClientRect().bottom - innerHeight * 0.5
      for (let y = cards[0]!.getBoundingClientRect().top; y < last; y += 90) {
        scrollTo({ top: y, behavior: 'instant' })
        await frame(); await frame(); await frame()
        const seen = cards.filter((c) => { const r = c.getBoundingClientRect(); return r.bottom > 56 && r.top < innerHeight }).map((c) => c.closest('.year')!.id.slice(1))
        const year = document.querySelector('[data-now-year]')!.textContent!
        if (seen.length && !seen.includes(year)) wrong.push(`at ${Math.round(y)}: ${year}, with ${[...new Set(seen)]} on the screen`)
      }
      return wrong
    })
    assert.deepEqual(wrong, [])
    await close()
  })
})

test('every word of a code sample stands out from its ground by 4.5 to 1', async () => {
  const { page, close } = await open('/')
  for (const path of PAGES.filter((p) => /^\/(work|articles|cases)\//.test(p))) {
    await page.goto(origin + path)
    const faint = await page.evaluate(() => {
      const ctx = Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d')!
      const over = (...colours: string[]) => {
        ctx.clearRect(0, 0, 1, 1)
        for (const c of colours) { ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1) }
        const [r, g, b] = [...ctx.getImageData(0, 0, 1, 1).data].map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4 })
        return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
      }
      return [...document.querySelectorAll('pre')].flatMap((pre) => {
        const ground = getComputedStyle(pre).backgroundColor
        return [...pre.querySelectorAll('.line span')].filter((s) => s.textContent!.trim()).flatMap((s) => {
          const contrast = (over(ground, getComputedStyle(s).color) + 0.05) / (over(ground) + 0.05)
          return contrast < 4.5 ? [`${contrast.toFixed(2)}: ${s.textContent!.slice(0, 30)}`] : []
        })
      })
    })
    assert.deepEqual(faint, [], path)
  }
  await close()
})

test('the description and the share preview are in the language of the page', async (t) => {
  const { page, close } = await open('/')
  const metas = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('meta[name="description"], meta[property="og:title"], meta[property="og:description"]')]
    .map((m) => [m.getAttribute('name') ?? m.getAttribute('property'), m.getAttribute('content')!])))
  for (const path of PAGES) await t.test(path, async () => {
    await page.goto(origin + path)
    const zh = await metas()
    assert.match(zh['description']!, /\p{Script=Han}/u)
    assert.equal(zh['og:description'], zh['description'])
    assert.equal(zh['og:title'], await page.title())
    await page.locator('[data-toggle="lang"]').click()
    const en = await metas()
    assert.doesNotMatch(en['description']! + en['og:description'], /\p{Script=Han}/u)
    assert.equal(en['og:title'], await page.title())
    assert.ok(!zh['description']!.includes(en['description']!.slice(0, 20)), 'the Chinese page describes itself in English too')
    await page.reload()
    assert.deepEqual(await metas(), en)
    await page.locator('[data-toggle="lang"]').click()
    assert.deepEqual(await metas(), zh)
  })
  await close()
})
