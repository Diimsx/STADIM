import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const edukasi = defineCollection({
  loader: glob({ pattern: '*.md', base: 'src/content/edukasi' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    publishedDate: z.string(),
    author: z.string().default('Tim STADIM'),
    order: z.number().default(0),
    tags: z.array(z.string()).default([]),
    relatedTool: z.string().optional(),
    relatedToolUrl: z.string().optional(),
  }),
});

export const collections = { edukasi };
