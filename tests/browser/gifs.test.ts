import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import type { Page } from 'playwright-core'
import { readWorks } from '../../scripts/read-works.ts'
import { DESKTOP, PHONE, open, shut } from './browser.ts'

const FLAGSHIPS = ['kinder-track', 'ledgerly', 'nonnai']
const WITH_A_GIF = readWorks().filter((w) => w.clip && !Array.isArray(w.clip)).map((w) => w.slug)
const NARROW = { width: 320, height: 640 }

after(shut)

/** Moves the GIF a screen away, closer than the distance at which Chrome loads a lazy picture by itself. */
const pushAway = () => {
  const style = new CSSStyleSheet()
  style.replaceSync('.work-top { margin-bottom: 900px !important }')
  document.adoptedStyleSheets = [style]
}

const gifsAsked = (page: Page) => page.evaluate(() => {
  const clips = [...document.querySelectorAll<HTMLElement>('[data-gif]')].map((frame) => new URL(frame.dataset.gif!, location.href).href)
  return performance.getEntriesByType('resource').filter((e) => clips.includes(e.name)).length
})
const toClip = async (page: Page) => {
  await page.locator('.clip').scrollIntoViewIfNeeded()
  await page.waitForTimeout(400)
}
/** What a visitor sees in the frame: the picture on top at its middle, once it has loaded. */
const shown = (page: Page) => page.evaluate(async () => {
  const frame = document.querySelector('.clip-frame')!
  frame.scrollIntoView({ block: 'center', behavior: 'instant' })
  const { left, top, width, height } = frame.getBoundingClientRect()
  const img = document.elementFromPoint(left + width / 2, top + height / 2) as HTMLImageElement
  await img.decode()
  return { gif: img.currentSrc === new URL((frame as HTMLElement).dataset.gif!, location.href).href, alt: img.getAttribute('alt'), ratio: width / height, own: img.naturalWidth / img.naturalHeight, stretched: img.offsetWidth > img.naturalWidth + 1, fills: Math.abs(img.offsetWidth - width) < 1 && Math.abs(img.offsetHeight - height) < 1 }
})

for (const slug of WITH_A_GIF) test(`${slug} loads its GIF only near the screen, and shows it whole`, async (t) => {
  for (const size of [NARROW, PHONE, DESKTOP]) await t.test(`${size.width}px`, async () => {
    const { page, errors, close } = await open(`/work/${slug}/`, { size, before: pushAway, until: 'networkidle' })
    assert.equal(await gifsAsked(page), 0)
    await toClip(page)
    const { gif, ratio, own, fills, stretched } = await shown(page)
    assert.ok(gif && fills)
    assert.equal(stretched, false, 'shown larger than it was made')
    assert.ok(Math.abs(ratio / own - 1) < 0.02, `shown at ${ratio}, made at ${own}`)
    assert.deepEqual(errors, [])
    await close()
  })
})

test('the works with moving pictures play them on their own page', () => {
  for (const slug of ['ai-coding-crash-course', 'block-breaker', 'datingapp', 'glitch-garden', 'iae', 'kinder-track', 'laser-defender', 'ledgerly', 'nonnai', 'one-screw', 'screwman', 'zombier']) assert.ok(WITH_A_GIF.includes(slug), slug)
})

test('a work with two clips plays both', async (t) => {
  for (const size of [PHONE, DESKTOP]) await t.test(`${size.width}px`, async () => {
    const { page, errors, close } = await open('/work/first-steps-in-unity/', { size })
    const frames = await page.locator('.clip-frame').all()
    assert.equal(frames.length, 2)
    for (const frame of frames) {
      await frame.scrollIntoViewIfNeeded()
      const gif = frame.locator(`img[src="${await frame.getAttribute('data-gif')}"]`)
      await gif.waitFor()
      assert.ok(await gif.evaluate(async (img: HTMLImageElement) => { await img.decode(); return img.offsetWidth <= img.naturalWidth + 1 }))
    }
    assert.deepEqual(errors, [])
    await close()
  })
})

test('with reduced motion a still picture stands in for each GIF, and the GIF never loads', async (t) => {
  for (const slug of WITH_A_GIF) await t.test(slug, async () => {
    const { page, close } = await open(`/work/${slug}/`, { reduced: true })
    await toClip(page)
    const { gif, fills } = await shown(page)
    assert.deepEqual({ gif, fills, asked: await gifsAsked(page) }, { gif: false, fills: true, asked: 0 })
    assert.notEqual(await page.locator('.clip img').first().getAttribute('alt'), '')
    await close()
  })
})

test('the pause button puts the still back, and pressing it again plays the GIF', async () => {
  const { page, close } = await open('/work/ledgerly/')
  await toClip(page)
  assert.equal((await shown(page)).gif, true)
  await page.locator('[data-toggle="motion"]').click()
  assert.equal((await shown(page)).gif, false)
  await page.locator('[data-toggle="motion"]').click()
  assert.equal((await shown(page)).gif, true)
  await close()
})

const caption = (page: Page) => page.locator('.clip figcaption').innerText()
const says = async (page: Page) => { const { gif, alt } = await shown(page); return { gif, alt } }

test('each GIF says what it shows, in the language the page is in', async (t) => {
  for (const slug of WITH_A_GIF) await t.test(slug, async () => {
    const { page, close } = await open(`/work/${slug}/`)
    await toClip(page)
    const zh = await caption(page)
    assert.deepEqual(await says(page), { gif: true, alt: zh })
    await page.locator('[data-toggle="lang"]').click()
    const en = await caption(page)
    assert.notEqual(en, zh)
    assert.deepEqual(await says(page), { gif: true, alt: en })
    await page.locator('[data-toggle="motion"]').click()
    await page.locator('[data-toggle="lang"]').click()
    await page.locator('[data-toggle="motion"]').click()
    assert.deepEqual(await says(page), { gif: true, alt: zh })
    await close()
  })
})

test('the three flagship pages promise nothing that is still to come', async (t) => {
  for (const slug of FLAGSHIPS) await t.test(slug, async () => {
    const { page, close } = await open(`/work/${slug}/`)
    assert.equal(await page.locator('.pending, .mark-pending').count(), 0)
    await close()
  })
})
