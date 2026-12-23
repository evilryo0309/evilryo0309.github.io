/** Test Exclusion: starts Unity, Chrome and ffmpeg. It stops when shots.ts and the repo do not hold the same shaders. */
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { cpSync, createReadStream, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { dirname, extname, join, resolve } from 'node:path'
import { chromium, type Browser } from 'playwright-core'
import sharp from 'sharp'
import { SHOTS } from './shots.ts'

const SIZE = 960
const FPS = 24
const FADE = 1
const UNITY = process.env.UNITY ?? 'C:/Program Files/Unity/Hub/Editor/6000.7.1f1/Editor/Unity.exe'
const MODULES = ['imageconversion', 'jsonserialize', 'physics', 'unitywebrequest']

const [given, ...only] = process.argv.slice(2)
if (!given) throw new Error('Usage: node scripts/shaders/shoot.ts <folder of the shader repo> [CH8/Glass ...]')
const repo = resolve(given)
const out = join(import.meta.dirname, '../../src/assets/shaders')
const work = join(tmpdir(), 'shader-booth')
const web = join(work, 'web')

const inRepo = readdirSync(join(repo, 'Assets'), { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.shader')).map((file) => file.replaceAll('\\', '/').replace('.shader', ''))
const odd = [...inRepo.filter((id) => !SHOTS[id]), ...Object.keys(SHOTS).filter((id) => !inRepo.includes(id))]
if (odd.length) throw new Error(`Only in the repo or only in shots.ts: ${odd.join(', ')}`)

async function run(command: string, args: string[]) {
  const [code] = await once(spawn(command, args, { windowsHide: true, stdio: 'ignore' }), 'close')
  if (code !== 0) throw new Error(`${command} ended with ${code}`)
}

/** Builds a copy, so the repo stays on the Unity version it was written in. */
async function build() {
  const project = join(work, 'project')
  rmSync(project, { recursive: true, force: true })
  mkdirSync(join(project, 'Packages'), { recursive: true })
  for (const folder of ['Assets', 'ProjectSettings']) cpSync(join(repo, folder), join(project, folder), { recursive: true })
  cpSync(join(import.meta.dirname, 'unity'), join(project, 'Assets/Booth'), { recursive: true })
  writeFileSync(join(project, 'Packages/manifest.json'), JSON.stringify({ dependencies: Object.fromEntries(MODULES.map((name) => [`com.unity.modules.${name}`, '1.0.0'])) }))
  await run(UNITY, ['-batchmode', '-nographics', '-quit', '-projectPath', project, '-buildTarget', 'WebGL', '-executeMethod', 'BoothBuild.Build', '-boothOut', web, '-logFile', join(work, 'unity.log')])
}

/** A turning object ends where it began. The clock of a shader does not, so the last second fades into the first. */
function encode(id: string, loop: number, fade: boolean) {
  const size = `vflip,scale=480:480:flags=lanczos,format=yuv420p`
  const filter = fade
    ? `[0]${size},split[a][b];[a]trim=start=${FADE},setpts=PTS-STARTPTS[rest];[b]trim=end=${FADE},setpts=PTS-STARTPTS[first];[rest][first]xfade=duration=${FADE}:offset=${loop - FADE}`
    : `[0]${size}`
  return spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${SIZE}x${SIZE}`, '-r', `${FPS}`, '-i', '-',
    '-filter_complex', filter, '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-movflags', '+faststart', join(out, `${id}.mp4`)],
  { windowsHide: true, stdio: ['pipe', 'ignore', 'inherit'] })
}

const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.wasm': 'application/wasm' }

/** One page for each shader, because Chrome keeps every frame a page has sent. */
async function take(browser: Browser, id: string) {
  const { loop = 0, scene, ...shot } = SHOTS[id]!
  mkdirSync(dirname(join(out, id)), { recursive: true })
  const fade = !shot.swing && !shot.speed
  const frames = loop ? (loop + (fade ? FADE : 0)) * FPS : 1
  const order = { size: SIZE, fps: FPS, ground: '#0E0A24', zoom: 1, speed: 1, ...shot, scene: `Assets/${scene}.unity`, frames }
  const clip = loop ? encode(id, loop, fade) : undefined
  let sent = 0
  const { promise: done, resolve: finish, reject: fail } = Promise.withResolvers<void>()

  const server = createServer(async (request, response) => {
    try {
      const { pathname } = new URL(request.url!, 'http://x')
      const file = join(web, pathname === '/' ? 'index.html' : pathname)
      if (pathname === '/shot.json') response.end(JSON.stringify(order))
      else if (pathname === '/frame') {
        const frame = Buffer.concat(await request.toArray())
        if (!sent++) await sharp(frame, { raw: { width: SIZE, height: SIZE, channels: 4 } }).flip().removeAlpha().webp({ quality: 88 }).toFile(join(out, `${id}.webp`))
        if (clip && !clip.stdin.write(frame)) await once(clip.stdin, 'drain')
        response.end()
      } else if (pathname === '/done') {
        response.end()
        finish()
      } else if (existsSync(file)) {
        response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' })
        createReadStream(file).pipe(response)
      } else response.writeHead(404).end()
    } catch (error) {
      fail(error)
    }
  }).listen(0)

  const page = await browser.newPage()
  page.on('console', (message) => { if (message.type() === 'error' && !message.text().includes('404')) fail(new Error(`${id}: ${message.text()}`)) })
  page.on('pageerror', fail)
  await page.goto(`http://localhost:${(server.address() as AddressInfo).port}/`)
  await done
  await page.close()
  server.close()
  if (clip) {
    clip.stdin.end()
    const [code] = await once(clip, 'close')
    if (code !== 0) throw new Error(`${id}: ffmpeg ended with ${code}`)
  }
  if (sent !== frames) throw new Error(`${id}: ${sent} frames came back, not ${frames}`)
  console.log(id, frames)
}

if (!only.length || !existsSync(join(web, 'index.html'))) await build()
const browser = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--use-angle=d3d11'] })
try {
  for (const id of Object.keys(SHOTS)) if (!only.length || only.includes(id)) await take(browser, id)
} finally {
  await browser.close()
}
