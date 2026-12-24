import type { APIRoute, GetStaticPaths } from 'astro'
import { posterOf, type Outlines } from '../../core/poster.ts'
import outlines from '../../generated/outlines.json'
import { loadWorks, type Work } from '../../works.ts'

export const getStaticPaths = (async () => {
  const { works } = await loadWorks()
  return works.filter((w) => !w.images.length).map((w) => ({ params: { slug: w.slug }, props: { w } }))
}) satisfies GetStaticPaths

export const GET: APIRoute<{ w: Work }> = ({ props: { w } }) =>
  new Response(posterOf(w, outlines as unknown as Outlines), { headers: { 'Content-Type': 'image/svg+xml' } })
