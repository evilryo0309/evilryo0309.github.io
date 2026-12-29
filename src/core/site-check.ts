import type { Visibility } from './entry.ts'
import { sharePicture } from './share.ts'

export interface ShownWork { slug: string; name: string; visibility: Visibility; repo?: string | undefined; mentions?: readonly string[] | undefined }

const HOME = 'index.html'
const ORIGIN = 'https://evilryo0309.github.io'
/** Other repos publish these under this site's address, so they are never in this build. */
const PUBLISHED_ELSEWHERE = ['/demos/', '/three-shops/']
const EMAIL = /mailto:|[\w.+-]+@[\w-]+(\.[\w-]+)*\.[a-z]{2,}/i
const pageOf = (slug: string) => `work/${slug}/index.html`

function targets(html: string): string[] {
  const single = [...html.matchAll(/\s(?:href|src|content)="([^"]*)"/g)].map((m) => m[1]!)
  const sets = [...html.matchAll(/\ssrcset="([^"]*)"/g)].flatMap((m) => m[1]!.split(',').map((s) => s.trim().split(/\s+/)[0]!))
  return [...single, ...sets]
    .filter((url) => /^(\/(?!\/)|\.)/.test(url) || url.startsWith(`${ORIGIN}/`))
    .filter((url) => !PUBLISHED_ELSEWHERE.some((path) => url.replace(ORIGIN, '').startsWith(path)))
}

function fileFor(url: string, page: string): string {
  const path = decodeURIComponent(new URL(url, `${ORIGIN}/${page}`).pathname).slice(1)
  return path === '' || path.endsWith('/') ? `${path}index.html` : path
}

const OWNER = 'evilryo0309/'

const reposIn = (html: string) => new Set([...html.matchAll(/github\.com\/([\w.-]+\/[\w.-]+)/gi)].map((m) => m[1]!.toLowerCase()))

export function siteProblems(files: ReadonlyMap<string, string>, works: readonly ShownWork[]): string[] {
  const problems: string[] = []
  const closed = works.filter((w) => w.visibility === 'private')
  const owned = reposIn(works.flatMap((w) => [w.repo, ...(w.mentions ?? [])]).join(' '))
  const pages = new Set(works.map((w) => pageOf(w.slug)))
  const home = files.get(HOME) ?? ''

  for (const w of works) {
    const page = files.get(pageOf(w.slug))
    if (page === undefined) problems.push(`${w.slug} has no page`)
    else if (w.visibility === 'private') {
      if (!page.includes('data-visibility="private"')) problems.push(`${pageOf(w.slug)} does not say that ${w.slug} is private`)
      if (reposIn(page).size) problems.push(`${pageOf(w.slug)} links to a repo, but ${w.slug} is private`)
    }
    if (!home.includes(`href="/work/${w.slug}/"`)) problems.push(`${w.slug} is not on the home page`)
  }

  for (const [path, text] of files) {
    if (!path.endsWith('.html')) continue
    if (path.startsWith('work/') && !pages.has(path)) problems.push(`${path} shows a work that has no entry`)
    if (EMAIL.test(text)) problems.push(`${path} holds an email address`)
    for (const repo of reposIn(text)) {
      const shut = closed.find((w) => [w.slug, w.name].some((n) => n.toLowerCase() === repo.split('/')[1]))
      if (shut) { if (path !== pageOf(shut.slug)) problems.push(`${path} links to the repo of ${shut.slug}, which is private`) }
      else if (repo.startsWith(OWNER) && !owned.has(repo)) problems.push(`${path} links to github.com/${repo}, which belongs to no shown work`)
    }
    for (const url of new Set(targets(text))) {
      if (!files.has(fileFor(url, path))) problems.push(`${path} points at ${url}, which was not built`)
    }
  }
  return problems
}

export const shareProblems = (files: ReadonlyMap<string, string>): string[] =>
  [...files].flatMap(([path, html]) => {
    const page = path.match(/^((?:work|articles|cases)\/.+\/)index\.html$/)?.[1]
    if (!page) return []
    const picture = sharePicture(`/${page}`)
    const shown = files.has(picture.slice(1)) && html.includes(`property="og:image" content="${ORIGIN}${picture}"`)
    return shown ? [] : [`${path} has no share picture of its own`]
  })
