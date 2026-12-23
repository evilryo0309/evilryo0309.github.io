import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import type { Page } from 'playwright-core'
import { SHOTS } from '../../scripts/shaders/shots.ts'
import { DESKTOP, PHONE, open, origin, shut } from './browser.ts'

const ids = Object.keys(SHOTS).sort()
const moving = ids.filter((id) => SHOTS[id]!.loop)
const SOURCE = 'https://github.com/evilryo0309/ShaderDevelopmentFromScratchForUnityWithCg/blob/HEAD/Assets/'

after(shut)

const fetched = (page: Page, type: RegExp) => page.evaluate(({ source }) =>
  performance.getEntriesByType('resource').map((e) => e.name).filter((name) => new RegExp(source).test(name)), { source: type.source })
const PICTURE = /\.(avif|webp)$/
const walk = async (page: Page) => {
  for (const tile of await page.locator('.tile').all()) {
    await tile.evaluate((el) => el.scrollIntoView({ behavior: 'instant', block: 'center' }))
    await tile.locator('img').evaluate((img: HTMLImageElement) => img.decode())
  }
}
const clips = (page: Page) => page.$$eval('.tile video', (all) => (all as HTMLVideoElement[]).map((video) => {
  const { top, bottom, height } = video.getBoundingClientRect()
  return { id: video.closest('.tile')!.id, plays: !video.paused && video.currentTime > 0, share: Math.max(0, Math.min(bottom, innerHeight) - Math.max(top, 0)) / height }
}))

for (const size of [DESKTOP, PHONE]) for (const lang of ['zh', 'en']) test(`every shader has a tile with a picture, a line and its source, at ${size.width}px in ${lang}`, async () => {
  const { page, errors, close } = await open('/work/shader-development/', { size, before: lang === 'en' ? () => localStorage.setItem('lang', 'en') : undefined })
  await page.locator('a[href="/shaders/"]').click()
  await page.waitForURL(`${origin}/shaders/`)
  await walk(page)
  const tiles = await page.$$eval('.tile', (all) => all.map((tile) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: 32, height: 32 })
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(tile.querySelector('img')!, 0, 0, 32, 32)
    const light = Array.from({ length: 1024 }, (_, i) => Math.max(...ctx.getImageData(i % 32, Math.floor(i / 32), 1, 1).data.subarray(0, 3)))
    return {
      id: tile.id,
      name: tile.querySelector('h3')!.innerText,
      line: tile.querySelector('p')!.innerText,
      source: tile.querySelector('a')!.href,
      contrast: Math.max(...light) - Math.min(...light),
    }
  }))
  assert.deepEqual(tiles.map((t) => t.id).sort(), ids)
  assert.deepEqual(tiles.filter((t) => t.name !== t.id.split('/')[1] || t.source !== `${SOURCE}${t.id}.shader`), [])
  assert.deepEqual(tiles.filter((t) => t.line.length < 10), [])
  assert.deepEqual(tiles.filter((t) => t.contrast < 30), [], 'no picture is blank')
  assert.deepEqual(errors, [])
  await close()
})

/** Waits for the pictures on the screen to show, then for half a second in which no other picture arrives. */
const settle = async (page: Page) => {
  await page.waitForFunction(() => {
    const onScreen = [...document.querySelectorAll<HTMLImageElement>('.tile img')].filter((img) => {
      const { top, bottom } = img.getBoundingClientRect()
      return bottom > 0 && top < innerHeight
    })
    return onScreen.length > 0 && onScreen.every((img) => img.complete && img.naturalWidth > 0)
  })
  const arrived = async () => (await fetched(page, PICTURE)).length
  for (let before = -1, now = await arrived(); now !== before; now = await arrived()) {
    before = now
    await page.waitForTimeout(500)
  }
}

/** Holds the first layout back until the network has gone quiet, as a busy machine can. Lazy pictures start at that layout. */
const layOutLate = () => {
  const hide = new CSSStyleSheet()
  hide.replaceSync('html { display: none }')
  document.adoptedStyleSheets = [hide]
  addEventListener('load', () => setTimeout(() => { document.adoptedStyleSheets = [] }, 1000))
}

for (const late of [false, true]) test(`a phone loads the pictures near the screen and no clip it cannot see${late ? ', also when its first layout comes late' : ''}`, async () => {
  const { page, close } = await open('/shaders/', { size: PHONE, until: 'networkidle', before: late ? layOutLate : undefined })
  await settle(page)
  const pictures = await fetched(page, PICTURE)
  assert.ok(pictures.length > 0 && pictures.length < ids.length / 2, `${pictures.length} pictures`)
  const seen = (await clips(page)).filter((c) => c.share > 0).length
  assert.ok((await fetched(page, /\.mp4$/)).length <= seen)
  await close()
})

test('clips on the screen play, the ones off it stop, and the pause button stops them all', async (t) => {
  for (const size of [DESKTOP, PHONE]) await t.test(`${size.width}px`, async () => {
    const { page, close } = await open('/shaders/', { size })
    for (const id of ['CH3/BumpDiffuse', 'CH8/VFPlasma']) {
      await page.evaluate((id) => document.getElementById(id)!.scrollIntoView({ behavior: 'instant', block: 'center' }), id)
      await page.waitForFunction((id) => { const v = document.getElementById(id)!.querySelector('video')!; return !v.paused && v.currentTime > 0.2 }, id)
      await page.waitForTimeout(300)
      assert.deepEqual((await clips(page)).filter((c) => c.plays !== c.share > 0.35), [])
    }
    await page.locator('[data-toggle="motion"]').click()
    assert.deepEqual((await clips(page)).filter((c) => c.plays), [])
    await page.locator('[data-toggle="motion"]').click()
    await page.waitForFunction(() => [...document.querySelectorAll('video')].some((v) => !v.paused))
    await close()
  })
})

test('with reduced motion there are only still pictures', async () => {
  const { page, close } = await open('/shaders/', { size: PHONE, reduced: true })
  await walk(page)
  assert.equal(await page.locator('.tile video').count(), moving.length)
  assert.deepEqual(await fetched(page, /\.mp4$/), [])
  assert.deepEqual((await clips(page)).filter((c) => c.plays), [])
  await close()
})
