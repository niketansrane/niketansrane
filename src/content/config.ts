import { defineCollection, z } from 'astro:content';

const blogs = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    excerpt: z.string(),
    excerptHome: z.string().optional(),
    datetime: z.string(),
    dateDisplay: z.string(),
    lastmod: z.string(),
    readingTime: z.string(),
    category: z.enum(['technical', 'personal']).default('technical'),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { blogs };
