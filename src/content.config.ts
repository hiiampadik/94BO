import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const image = z.object({
  id: z.string(),
  caption: z.string().optional(),
  credit: z.string().optional(),
});

const historie = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/historie' }),
  schema: z.object({
    title: z.string(),
    order: z.number(),
    period: z.string(),
    source: z.string().optional(),
    date: z.string().optional(),
    author: z.string().optional(),
    note: z.string().optional(),
    ban: z.boolean().optional(),
    layout: z.enum(['roster', 'relay']).optional(),
    roster: z.array(z.tuple([z.string(), z.string()])).optional(),
    images: z.array(image).default([]),
    dolepy: z.array(image).default([]),
  }),
});

const tabory = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/tabory' }),
  schema: z.object({
    number: z.number().nullable(),
    kind: z.enum(['stanovy', 'putovni', 'vanoce', 'neprobehl']),
    title: z.string(),
    subtitle: z.string().optional(),
    yearFrom: z.number(),
    yearTo: z.number().nullable(),
    yearsLabel: z.string(),
    district: z.string().optional(),
    dates: z.string().nullable().optional(),
    distance: z.string().nullable().optional(),
    source: z.string().optional(),
    lat: z.number().optional(),
    lon: z.number().optional(),
    gpxName: z.string().optional(),
    themes: z.array(z.object({ year: z.number(), theme: z.string().nullable() })).default([]),
    images: z.array(image).default([]),
    noPhotos: z.boolean().optional(),
  }),
});

const tradice = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/tradice' }),
  schema: z.object({
    title: z.string(),
    order: z.number(),
    author: z.string().optional(),
    year: z.number().optional(),
    layout: z.enum(['objects']).optional(),
    images: z.array(image).default([]),
    dolepy: z.array(image).default([]),
  }),
});

const stranky = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/stranky' }),
  schema: z.object({
    title: z.string(),
    author: z.string().optional(),
    year: z.number().optional(),
  }),
});

export const collections = { historie, tabory, tradice, stranky };
