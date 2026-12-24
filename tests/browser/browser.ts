import { createServer } from 'node:http'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { extname, join, sep } from 'node:path'
import type { AddressInfo } from 'node:net'
import { chromium, type Page } from 'playwright-core'

const dist = join(import.meta.dirname, '../../dist')
export const PAGES = readdirSync(dist, { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.html'))
  .map((file) => `/${file.split(sep).join('/').replace(/index\.html$/, '')}`)
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.gif': 'image/gif', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2', '.mp4': 'video/mp4',
}

const servers = [{}, { 'cache-control': 'max-age=600' }].map((caching) => createServer((request, response) => {
  let file = join(dist, decodeURIComponent(new URL(request.url!, 'http://x').pathname))
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html')
  const found = existsSync(file)
  if (!found) file = join(dist, '404.html')
  response.writeHead(found ? 200 : 404, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', ...caching })
  response.end(readFileSync(file))
}).listen(0))
/** The second one lets the browser keep each file for ten minutes, as GitHub Pages does. */
export const [origin, cachedOrigin] = servers.map((s) => `http://localhost:${(s.address() as AddressInfo).port}`) as [string, string]

/** Playwright turns off the page that Back restores as it was left, and a visitor's browser has it. */
const browser = await chromium.launch({ channel: 'chrome', ignoreDefaultArgs: ['--disable-back-forward-cache'] })

export const DESKTOP = { width: 1440, height: 900 }
export const PHONE = { width: 390, height: 844 }

export interface Opened { page: Page; errors: string[]; close(): Promise<void> }

export async function open(path: string, { size = DESKTOP, phone = size.width <= 860, locale = 'zh-TW', reduced = false, from = origin, before, until = 'load' }: { size?: { width: number; height: number }; phone?: boolean; locale?: string; reduced?: boolean; from?: string; before?: () => void; until?: 'load' | 'networkidle' } = {}): Promise<Opened> {
  const context = await browser.newContext({ viewport: size, locale, isMobile: phone, hasTouch: phone, reducedMotion: reduced ? 'reduce' : 'no-preference' })
  if (before) await context.addInitScript(before)
  const page = await context.newPage()
  const errors: string[] = []
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto(from + path, { waitUntil: until })
  await page.evaluate(() => document.fonts.ready)
  return { page, errors, close: () => context.close() }
}

export async function shut() {
  await browser.close()
  servers.forEach((s) => s.close())
}
