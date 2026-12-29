import { test } from 'node:test'
import assert from 'node:assert/strict'
import { shareProblems, siteProblems } from '../src/core/site-check.ts'

const works = [
  { slug: 'open', name: 'open', visibility: 'public', repo: 'https://github.com/evilryo0309/open' },
  { slug: 'shut', name: 'shut', visibility: 'private' },
] as const
const mark = '<span data-visibility="private">私有</span>'
const good = () => new Map([
  ['index.html', `<a href="/work/open/">open</a><a href="/work/shut/">shut</a>${mark}<a href="https://github.com/evilryo0309">GitHub</a>`],
  ['work/open/index.html', '<a href="https://github.com/evilryo0309/open">code</a><img src="/covers/open.svg" srcset="/covers/open.svg 1x, /covers/open.svg?v=2 2x"><a href="#top">up</a>'],
  ['work/shut/index.html', `${mark}<a href="/#y2026">back</a><a href="./">here</a>`],
  ['covers/open.svg', '<svg/>'],
])
const after = (path: string, change: (html: string) => string) => {
  const files = good()
  files.set(path, change(files.get(path) ?? ''))
  return siteProblems(files, works)
}

test('a sound site has no problems', () => {
  assert.deepEqual(siteProblems(good(), works), [])
})

test('a link or picture that leads nowhere is reported', () => {
  assert.deepEqual(after('work/open/index.html', (h) => h.replace('src="/covers/open.svg"', 'src="/covers/gone.svg"')), ['work/open/index.html points at /covers/gone.svg, which was not built'])
  assert.deepEqual(after('index.html', (h) => h + '<a href="/work/lost/">x</a>'), ['index.html points at /work/lost/, which was not built'])
  assert.deepEqual(after('index.html', (h) => h + '<img srcset="/a.avif 360w, /covers/open.svg 640w">'), ['index.html points at /a.avif, which was not built'])
})

test('a work with no page, or that the home page does not link, is reported', () => {
  const files = good()
  files.delete('work/open/index.html')
  assert.deepEqual(siteProblems(files, works), ['open has no page', 'index.html points at /work/open/, which was not built'])
  assert.deepEqual(after('index.html', (h) => h.replace('/work/open/', '/#')), ['open is not on the home page'])
})

test('a link to a private work on GitHub is reported on any page', () => {
  assert.deepEqual(after('index.html', (h) => h + '<a href="https://github.com/anyone/Shut">x</a>'), ['index.html links to the repo of shut, which is private'])
})

test('a private page may link to nobody\'s repo', () => {
  assert.deepEqual(after('work/shut/index.html', (h) => h + '<a href="https://github.com/anyone/other-name">x</a>'), ['work/shut/index.html links to a repo, but shut is private'])
  assert.deepEqual(after('work/shut/index.html', (h) => h + '<a href="https://github.com/evilryo0309">me</a>'), [])
})

test('a private page without its private mark is reported', () => {
  assert.deepEqual(after('work/shut/index.html', (h) => h.replace(mark, '')), ['work/shut/index.html does not say that shut is private'])
})

test('a page for a work with no entry is reported', () => {
  const files = good().set('work/ghost/index.html', '<p>x</p>')
  assert.deepEqual(siteProblems(files, works), ['work/ghost/index.html shows a work that has no entry'])
})

test('a link to one of his repos is reported unless a shown work owns it', () => {
  assert.deepEqual(after('index.html', (h) => h + '<a href="https://github.com/evilryo0309/laser-defender">x</a>'), ['index.html links to github.com/evilryo0309/laser-defender, which belongs to no shown work'])
  assert.deepEqual(after('index.html', (h) => h + '<a href="https://github.com/EvilRyo0309/open/blob/HEAD/a.c">x</a>'), [])
  assert.deepEqual(after('index.html', (h) => h + '<a href="https://github.com/someone/else">x</a>'), [])
})

test('a work may name another of his repos that its text links to', () => {
  const [open, shut] = works
  const files = good().set('all/index.html', '<a href="https://github.com/evilryo0309/notes">x</a>')
  assert.deepEqual(siteProblems(files, works), ['all/index.html links to github.com/evilryo0309/notes, which belongs to no shown work'])
  assert.deepEqual(siteProblems(files, [{ ...open, mentions: ['https://github.com/evilryo0309/notes'] }, shut]), [])
})

test('an email address is reported', () => {
  assert.deepEqual(after('index.html', (h) => h + '<a href="mailto:a@example.com">x</a>'), ['index.html holds an email address'])
  assert.deepEqual(after('index.html', (h) => h + 'write to a.b@example.com.'), ['index.html holds an email address'])
})

test('a link to a demo is not looked for in the build, because another repo serves /demos/', () => {
  assert.deepEqual(after('work/open/index.html', (h) => h + '<a href="/demos/open/">play</a><a href="https://evilryo0309.github.io/demos/open/">play</a>'), [])
  assert.deepEqual(after('work/open/index.html', (h) => h + '<a href="/demos-old/">x</a>'), ['work/open/index.html points at /demos-old/, which was not built'])
})

test('a link to the result page of Three Shops is not looked for in the build, because another repo serves /three-shops/', () => {
  const linked = (href: string) => after('work/open/index.html', (h) => h + `<a href="${href}">x</a>`)
  assert.deepEqual(linked('/three-shops/'), [])
  for (const gone of ['/three-shopsx/', '/three-shops-old/', '/work/three-shops/', '/three-shop/']) assert.deepEqual(linked(gone), [`work/open/index.html points at ${gone}, which was not built`])
})

test('a work, an article or a case page without a share picture of its own is reported', () => {
  const site = (card: string) => new Map([
    ['index.html', '<meta property="og:image" content="https://evilryo0309.github.io/share.png">'],
    ['work/open/index.html', '<meta property="og:image" content="https://evilryo0309.github.io/share/work/open.png">'],
    ['articles/folds/index.html', `<meta property="og:image" content="https://evilryo0309.github.io${card}">`],
    ['share/work/open.png', ''],
    ['share/articles/folds.png', ''],
  ])
  assert.deepEqual(shareProblems(site('/share/articles/folds.png')), [])
  assert.deepEqual(shareProblems(site('/share.png')), ['articles/folds/index.html has no share picture of its own'])
  const files = site('/share/articles/folds.png')
  files.delete('share/work/open.png')
  assert.deepEqual(shareProblems(files), ['work/open/index.html has no share picture of its own'])
})
