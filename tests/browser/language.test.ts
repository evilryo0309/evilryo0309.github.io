import { after, test } from 'node:test'
import assert from 'node:assert/strict'
import type { Page } from 'playwright-core'
import { DESKTOP, PHONE, open, shut } from './browser.ts'

after(shut)

const TITLES = { 'zh-Hant': 'Ian Ho 的作品展', en: 'Ian Ho, a gallery of side projects' }
const FIRST_VISITS = [['en-US', 'en'], ['ja-JP', 'en'], ['zh-TW', 'zh-Hant'], ['zh-CN', 'zh-Hant']] as const
const NAMED = [
  { path: '/?lang=en', locale: 'zh-TW', want: 'en' },
  { path: '/work/kinder-track/?lang=en', locale: 'zh-TW', chosen: 'zh', want: 'en' },
  { path: '/?lang=zh-TW', locale: 'en-US', want: 'zh-Hant' },
  { path: '/work/kinder-track/?lang=zh', locale: 'en-US', chosen: 'en', want: 'zh-Hant' },
]

/** The language the page says it is in, and the one its words are in. */
const spoken = (page: Page) => page.evaluate(() => [document.documentElement.lang, [...document.querySelectorAll<HTMLElement>('.bar .t')].find((t) => t.checkVisibility())!.lang])

test('a first visit is in Chinese for a Chinese browser and in English for any other', async (t) => {
  for (const size of [DESKTOP, PHONE]) for (const [locale, lang] of FIRST_VISITS) await t.test(`${locale} at ${size.width}px`, async () => {
    const { page, errors, close } = await open('/', { size, locale })
    assert.equal(await page.title(), TITLES[lang])
    assert.deepEqual(await spoken(page), [lang, lang])
    await page.goto(new URL('/work/kinder-track/', page.url()).href)
    assert.deepEqual(await spoken(page), [lang, lang])
    assert.deepEqual(errors, [])
    await close()
  })
})

test('an address that names a language opens in it whatever was chosen before, and the next page stays in it', async (t) => {
  for (const { path, locale, chosen, want } of NAMED) await t.test(`${path} in a ${locale} browser${chosen ? ` that chose ${chosen}` : ''}`, async () => {
    const { page, close } = await open('/404.html', { locale })
    if (chosen) await page.evaluate((lang) => localStorage.setItem('lang', lang), chosen)
    await page.goto(new URL(path, page.url()).href)
    assert.deepEqual(await spoken(page), [want, want])
    await page.locator('.bar a[href="/all/"]').click()
    await page.waitForURL(/\/all\/$/)
    assert.deepEqual(await spoken(page), [want, want])
    await close()
  })
})

test('an address that names a language the site does not have changes nothing', async () => {
  const { page, close } = await open('/?lang=fr', { locale: 'zh-TW' })
  assert.deepEqual(await spoken(page), ['zh-Hant', 'zh-Hant'])
  await close()
})

test('the switch beats the browser and the address, also after a reload', async (t) => {
  for (const [path, search] of [['/', ''], ['/?lang=en', ''], ['/?from=2014&lang=en', '?from=2014']] as const) await t.test(path, async () => {
    const { page, close } = await open(path, { locale: 'en-US' })
    await page.locator('[data-toggle="lang"]').click()
    assert.equal(new URL(page.url()).search, search)
    await page.reload()
    assert.deepEqual(await spoken(page), ['zh-Hant', 'zh-Hant'])
    await close()
  })
})
