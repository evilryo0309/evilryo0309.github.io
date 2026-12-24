import { after, before, test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../..', import.meta.url))
const copy = mkdtempSync(join(tmpdir(), 'site-'))
const LEFT_OUT = ['node_modules', 'dist', '.git', '.astro', 'tests']

const put = (file: string, text: string) => {
  mkdirSync(dirname(join(copy, file)), { recursive: true })
  writeFileSync(join(copy, file), text)
}
const read = (file: string) => readFileSync(join(copy, 'dist', file), 'utf8')
const build = () => {
  const { status, stdout, stderr } = spawnSync(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build'], { cwd: copy, encoding: 'utf8', windowsHide: true })
  const checked = status === 0 ? spawnSync(process.execPath, ['scripts/check-site.ts'], { cwd: copy, encoding: 'utf8', windowsHide: true }) : undefined
  return { status: checked?.status ?? status, output: stdout + stderr + (checked?.stdout ?? '') + (checked?.stderr ?? '') }
}

const work = (over: Record<string, string>) => Object.entries({
  name: 'paper-boat', date: "'2027-02-14'", visibility: 'public', repo: 'https://github.com/evilryo0309/paper-boat',
  stack: '[Paper]', zh: '一艘紙船。', en: 'A paper boat.', ...over,
}).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}\n`).join('')

before(() => {
  cpSync(root, copy, { recursive: true, filter: (from) => !LEFT_OUT.some((name) => from === join(root, name)) })
  const pictures = '.astro/cache/assets'
  if (existsSync(join(root, pictures))) cpSync(join(root, pictures), join(copy, pictures), { recursive: true })
  symlinkSync(join(root, 'node_modules'), join(copy, 'node_modules'), 'junction')
})
after(() => rmSync(copy, { recursive: true, force: true, maxRetries: 3 }))

test('a private work with a repo link stops the build', () => {
  put('src/content/works/paper-boat.yaml', work({ visibility: 'private' }))
  const { status, output } = build()
  assert.notEqual(status, 0)
  assert.match(output, /paper-boat is private, so it must not link to a repo/)
})

test('a work nobody agreed to show stops the build', () => {
  put('src/content/works/paper-boat.yaml', work({ date: "'2018-02-11'" }))
  const { status, output } = build()
  assert.notEqual(status, 0)
  assert.match(output, /paper-boat is not on the list of agreed works/)
})

test('new files alone give new pages', async (t) => {
  const head = (title: string, extra = '') => `---\ntitle: ${title}\nsummary: ${title}\n${extra}---\n`
  put('src/content/works/paper-boat.yaml', work({}))
  put('src/content/works/sealed-boat.yaml', work({
    name: 'sealed-boat', visibility: 'private', repo: '', demo: '/demos/sealed-boat/', demoNote: '{ zh: 船是虛構的。, en: The boat is made up. }',
    code: "{ file: src/fold.ts, lang: ts, text: 'fold(paper)', note: { zh: 摺一次。, en: One fold. } }",
  }))
  put('src/content/writing/folds/zh.md', head('摺法', "found: 摺了八次。\nkind: article\nwork: tdd-practice\ndate: '2027-03-01'\n") + '## 第一摺\n\n內文。\n\n```csharp\nint a = 1;\n```\n')
  put('src/content/writing/folds/en.md', head('Folds', 'found: It took eight folds.\n') + '## First fold\n\nText.\n')
  put('src/content/writing/launch/zh.md', head('下水', "kind: case\nwork: tdd-practice\ndate: '2027-03-02'\n") + '過程。\n')
  put('src/content/writing/launch/en.md', head('Launch') + "How it went. It's afloat.\n")
  const { status, output } = build()
  assert.equal(status, 0, output)

  await t.test('one work file with no picture adds a card, a list row, a cover and a page', () => {
    const home = read('index.html')
    assert.ok(home.indexOf('href="/work/paper-boat/"') < home.indexOf('data-year="2026"'), 'the newest work comes first')
    assert.match(home, /id="y2027"/)
    assert.match(read('all/index.html'), /href="\/work\/paper-boat\/"/)
    assert.match(read('covers/paper-boat.svg'), /^<svg/)
    assert.match(read('work/paper-boat/index.html'), /一艘紙船。[\s\S]*A paper boat\./)
  })

  await t.test('an article and a case page come from their folder, and their work links to them', () => {
    assert.match(read('articles/folds/index.html'), /第一摺[\s\S]*First fold/)
    assert.match(read('cases/launch/index.html'), /covers\/tdd-practice\.svg[\s\S]*過程。[\s\S]*How it went\./)
    const page = read('work/tdd-practice/index.html')
    assert.match(page, /href="\/articles\/folds\/"/)
    assert.match(page, /href="\/cases\/launch\/"/)
  })

  await t.test('the home page and the list name every article and case page, with its work and what was found', () => {
    const written = readdirSync(join(copy, 'src/content/writing'), { withFileTypes: true }).filter((d) => d.isDirectory())
    for (const file of ['index.html', 'all/index.html']) {
      const rows = read(file).match(/<ul class="pieces">.*?<\/ul>/s)![0].split('<li').slice(1)
      assert.equal(rows.length, written.length)
      assert.match(rows[0]!, /href="\/cases\/launch\/"[\s\S]*下水[\s\S]*Launch[\s\S]*tdd-practice/)
      assert.match(rows[1]!, /href="\/articles\/folds\/"[\s\S]*摺法[\s\S]*Folds[\s\S]*tdd-practice[\s\S]*摺了八次。[\s\S]*It took eight folds\./)
    }
  })

  await t.test('a work kept on a side branch links to that branch, for its code and for its excerpt', () => {
    const page = read('work/ostep-homework/index.html')
    assert.match(page, />Code<[\s\S]{0,40}<a href="https:\/\/github\.com\/evilryo0309\/ostep-homework\/tree\/playground">/)
    assert.match(page, /href="https:\/\/github\.com\/evilryo0309\/ostep-homework\/blob\/playground\/file-integrity\/hw\/check-xor\.c"/)
  })

  await t.test('a code sample from a work with no repo names its file and links nowhere', () => {
    const page = read('work/sealed-boat/index.html')
    assert.match(page, /<p class="work-file">src\/fold\.ts<\/p>/)
    assert.doesNotMatch(page, /href="undefined/)
  })

  await t.test('a demo on the sister host is a button on the page, and opens in the language of the page', () => {
    const page = read('work/sealed-boat/index.html')
    assert.match(page, /<a class="t play" lang="zh-Hant" href="\/demos\/sealed-boat\/">/)
    assert.match(page, /<a class="t play" lang="en" href="\/demos\/sealed-boat\/\?lang=en">/)
  })

  await t.test('what a visitor should know about a demo stands with its button', () => {
    const plays = read('work/sealed-boat/index.html').match(/<div class="plays">.*?<\/div>/s)![0]
    assert.match(plays, /船是虛構的。[\s\S]*The boat is made up\./)
  })

  await t.test('a link preview, which is read without running the page, holds both languages', () => {
    const words = (file: string, name: string) => read(file).match(new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)"`))![1]
    assert.equal(words('work/paper-boat/index.html', 'description'), 'A paper boat. 一艘紙船。')
    assert.equal(words('work/paper-boat/index.html', 'og:description'), 'A paper boat. 一艘紙船。')
    assert.equal(words('articles/folds/index.html', 'og:title'), 'Folds｜摺法｜Ian Ho')
  })

  await t.test('quotes stay straight, because the Chinese font draws curly ones a full character wide', () => {
    assert.match(read('cases/launch/index.html'), /It's afloat\./)
  })

  await t.test('the old address and the Pages switch are still there', () => {
    assert.ok(existsSync(join(copy, 'dist/.nojekyll')))
    assert.ok(existsSync(join(copy, 'dist/diary/2021/04/07/learning-footprint.html')))
  })
})
