import { defineCollection } from 'astro:content'
import { file, glob } from 'astro/loaders'
import { z } from 'astro/zod'
import { entryProblems, type Entry } from './core/entry.ts'
import { PENDING } from './core/pending.ts'
import { scenes } from './core/scenes/index.ts'

const both = z.object({ zh: z.string().min(1), en: z.string().min(1) }).strict()
const date = z.union([z.string(), z.number(), z.date()])
  .transform((d) => (d instanceof Date ? d.toISOString().slice(0, 10) : String(d)))
  .refine((d) => /^\d{4}(-\d{2}-\d{2})?$/.test(d), 'write a date as 2026-12-24, or as 2014 when only the year is known')

const code = z.object({
  file: z.string(),
  lang: z.string(),
  text: z.string(),
  note: both,
}).strict()

const playable = z.union([z.url(), z.string().regex(/^\/demos\/[\w-]+\/$/, 'write a demo as /demos/paper-boat/, or as a full address')])

const works = defineCollection({
  loader: glob({ pattern: '*.yaml', base: './src/content/works' }),
  schema: ({ image }) =>
    both.extend({
      name: z.string(),
      date,
      dateNote: both.optional(),
      visibility: z.enum(['public', 'private', 'unpublished']),
      remaking: z.boolean().default(false),
      highlight: z.boolean().default(false),
      repo: z.url().optional(),
      branch: z.string().optional(),
      mentions: z.array(z.url()).default([]),
      site: z.url().optional(),
      demo: z.union([playable, z.array(z.object({ name: z.string(), href: playable }).strict()).min(1)]).optional(),
      demoInChinese: z.boolean().default(false),
      demoNote: both.optional(),
      stack: z.array(z.union([z.string(), both])).default([]),
      credit: both.optional(),
      built: z.array(both).default([]),
      learned: z.array(both).default([]),
      gallery: both.extend({ href: z.string().startsWith('/'), images: z.array(image()).min(1) }).optional(),
      code: code.optional(),
      pending: z.array(z.union([z.enum(PENDING), both])).default([]),
      cover: z.object({
        tone: z.enum(['dark', 'tint', 'paper']).default('dark'),
        hue: z.number().min(0).max(360).optional(),
        scene: z.string().refine((s) => s in scenes, 'no scene of that name in src/core/scenes').optional(),
        caption: both.optional(),
        only: z.boolean().optional(),
      }).strict().default({ tone: 'dark' }),
      images: z.array(both.extend({ file: image(), fileEn: image().optional() })).default([]),
      clip: z.preprocess((clip) => (clip === undefined || Array.isArray(clip) ? clip : [clip]), z.array(both.extend({ file: image(), still: image() })).min(1).optional()),
    }).strict().superRefine((entry, ctx) => {
      for (const message of entryProblems(entry as Entry)) ctx.addIssue({ code: 'custom', message })
    }),
})

const writing = defineCollection({
  loader: glob({ pattern: '*/{zh,en}.md', base: './src/content/writing' }),
  schema: z.object({
    title: z.string().min(1),
    summary: z.string().min(1),
    found: z.string().min(1).optional(),
    kind: z.enum(['article', 'case']).optional(),
    work: z.string().optional(),
    date: date.optional(),
  }).strict(),
})

const shaders = defineCollection({
  loader: file('./src/content/shaders.yaml'),
  schema: both.extend({ id: z.string(), shaders: z.array(both.extend({ name: z.string() })) }),
})

export const collections = { works, writing, shaders }
