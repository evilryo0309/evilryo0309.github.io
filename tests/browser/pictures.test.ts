import { after, test } from 'node:test'
import assert from 'node:assert/strict'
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

test('a tap on a wide picture opens the picture itself, and the way back returns to the page', async () => {
  const { page, close } = await open('/work/kinder-track/', { size: PHONE })
  const work = page.url()
  await page.locator('.shots a').first().tap()
  await page.waitForURL(/\.webp$/)
  assert.ok(await page.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth) > PHONE.width)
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
