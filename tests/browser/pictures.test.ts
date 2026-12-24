import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import type { Page } from 'playwright-core'
import { readWorks } from '../../scripts/read-works.ts'
import { PHONE, open, shut } from './browser.ts'

const works = readWorks()
const OWN_PICTURES = '.work-cover .screen, .shots img, .clip-frame img'

after(shut)

test('every picture of a work opens on its own, larger than a phone shows it', async (t) => {
  for (const { slug } of works.filter((w) => (w.images as unknown[] | undefined)?.length)) await t.test(slug, async () => {
    const { page, errors, close } = await open(`/work/${slug}/`, { size: PHONE })
    const pictures = await page.$$eval(OWN_PICTURES, (all) => all.filter((img) => img.checkVisibility()).map((img) => ({ of: img.getAttribute('alt')!, shown: (img as HTMLElement).offsetWidth, href: img.closest('a')?.href })))
    assert.ok(pictures.length)
    assert.deepEqual(pictures.filter((p) => !p.href), [])
    const larger = await page.evaluate((hrefs) => Promise.all(hrefs.map(async (href) => { const img = new Image(); img.src = href; await img.decode(); return img.naturalWidth })), pictures.map((p) => p.href!))
    for (const [i, { of, shown }] of pictures.entries()) assert.ok(larger[i]! > shown, `${of}: ${shown}px on the page, ${larger[i]}px on its own`)
    assert.deepEqual(errors, [])
    await close()
  })
})

const shown = (page: Page) => page.locator('.work-cover .cover img, .shots img, .clip-frame img').evaluateAll((all) => all.filter((img) => img.checkVisibility()).map((img) => (img as HTMLElement).offsetWidth))
const zoom = (page: Page) => page.locator('dialog.zoom')

test('a tap on a picture opens it larger inside the page, and it scrolls to every edge', async (t) => {
  for (const slug of ['nonnai', 'datingapp', 'ai-coding-crash-course', 'socktuto', 'iae']) await t.test(slug, async () => {
    const { page, errors, close } = await open(`/work/${slug}/`, { size: PHONE, reduced: true })
    const address = page.url()
    const links = page.locator('.work-cover a:visible, .shots a:visible, .clip a:visible')
    const widths = await shown(page)
    assert.ok(widths.length)
    for (const [i, small] of widths.entries()) {
      await links.nth(i).evaluate((a) => a.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await links.nth(i).tap()
      await zoom(page).waitFor()
      assert.equal(page.url(), address)
      const picture = zoom(page).locator('img')
      const { width, wide, reach, alt, src } = await picture.evaluate(async (img: HTMLImageElement) => {
        await img.decode()
        const box = img.closest('dialog')!
        box.scrollTo(1e5, 1e5)
        const { right, bottom } = img.getBoundingClientRect()
        return { width: img.offsetWidth, wide: img.offsetWidth > img.offsetHeight, reach: right <= innerWidth + 1 && bottom <= innerHeight + 1, alt: img.alt, src: img.src }
      })
      assert.ok(width >= small * 1.4, `${small}px becomes ${width}px`)
      if (wide && slug !== 'iae') assert.ok(width >= PHONE.width * 2, `a wide picture is ${width}px`)
      assert.ok(reach, 'its far corner cannot be reached')
      assert.notEqual(alt, '')
      assert.equal(src, await links.nth(i).evaluate((a: HTMLAnchorElement) => a.href))
      await zoom(page).getByRole('button').tap()
      await zoom(page).waitFor({ state: 'hidden' })
    }
    assert.deepEqual(errors, [])
    await close()
  })
})

test('the close button, Back and Escape each close the picture and leave the reader where they were', async (t) => {
  const ways = {
    'close button': async (page: Page) => {
      const button = zoom(page).getByRole('button', { name: 'Close' })
      const { x, y, width, height } = (await button.boundingBox())!
      assert.ok(width >= 44 && height >= 44 && x >= 0 && y >= 0 && x + width <= PHONE.width, `${width}x${height} at ${x}, ${y}`)
      await button.tap()
    },
    Back: (page: Page) => page.evaluate(() => history.back()),
    Escape: (page: Page) => page.keyboard.press('Escape'),
  }
  for (const [name, leave] of Object.entries(ways)) await t.test(name, async () => {
    const { page, close } = await open('/work/nonnai/?lang=en', { size: PHONE, reduced: true })
    await page.locator('.shots a:visible, .clip a:visible').last().scrollIntoViewIfNeeded()
    const at = await page.evaluate(() => ({ y: scrollY, address: location.href, steps: history.length }))
    for (let time = 0; time < 2; time++) {
      await page.locator('.shots a:visible, .clip a:visible').last().tap()
      await zoom(page).waitFor()
      await zoom(page).evaluate((box) => box.scrollTo(200, 200))
      await leave(page)
      await zoom(page).waitFor({ state: 'hidden' })
      await page.waitForFunction(() => history.state?.zoom === undefined)
      assert.deepEqual(await page.evaluate(() => ({ y: scrollY, address: location.href, steps: history.length })), { ...at, steps: at.steps + 1 })
    }
    await close()
  })
})

test('a click on a computer still opens the picture itself, and the way back returns to the page', async () => {
  const { page, close } = await open('/work/kinder-track/', { reduced: true })
  const work = page.url()
  await page.locator('.shots a:visible, .work-cover a:visible').first().click()
  await page.waitForURL(/\.webp$/)
  await page.goBack({ waitUntil: 'commit' })
  assert.equal(page.url(), work)
  await close()
})

test('the stills under First steps in Unity are not the ones on its cover', async () => {
  const { page, close } = await open('/work/first-steps-in-unity/')
  const files = (inside: string) => page.$$eval(`${inside} a`, (all) => all.map((a) => (a as HTMLAnchorElement).href))
  const [cover, below] = [await files('.work-cover'), await files('.shots')]
  assert.ok(cover.length && below.length)
  assert.deepEqual(below.filter((href) => cover.includes(href)), [])
  await close()
})
