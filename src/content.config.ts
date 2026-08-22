import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

const posts = defineCollection({
  loader: glob({ base: "./src/content/posts", pattern: "**/*.{md,mdx}" }),
  schema: z.object({
    slug: z.string(),
    title: z.string(),
    description: z.string(),
    excerpt: z.string(),
    excerptHome: z.string().optional(),
    pubDate: z.coerce.date(),
    readingTime: z.string(),
    category: z.enum(["technical", "personal"]),
    tags: z.array(z.string()).default([]),
    image: z.string().optional(),
    imageAlt: z.string().optional(),
    mermaid: z.boolean().default(false),
    draft: z.boolean().default(false),
  }),
});

export const collections = { posts };
