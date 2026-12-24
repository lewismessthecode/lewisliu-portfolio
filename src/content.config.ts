import { defineCollection, z } from 'astro:content'
import { glob } from 'astro/loaders'

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './content/projects' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    tags: z.array(z.string()),
    github: z.string().optional(),
    demo: z.string().optional(),
    order: z.number().default(99),
    featuredOrder: z.number().optional(),
    image: z.string().optional(),
    date: z.coerce.date().optional(),
    year: z.union([z.number(), z.string()]).optional(),
    status: z.string().optional(),
    role: z.string().optional(),
    highlights: z.array(z.string()).optional(),
    media: z
      .array(
        z.object({
          src: z.string(),
          alt: z.string(),
          kind: z.enum(['image', 'video', 'gif']).optional(),
          poster: z.string().optional(),
        }),
      )
      .optional(),
  }),
})

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './content/posts' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    tags: z.array(z.string()),
    date: z.coerce.date(),
    type: z.literal('post').default('post'),
    lang: z.string().optional(),
    draft: z.boolean().default(false),
  }),
})

const notes = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './content/notes' }),
  schema: z.object({
    title: z.string(),
    tags: z.array(z.string()),
    date: z.coerce.date(),
    type: z.literal('note').default('note'),
    draft: z.boolean().default(false),
  }),
})

export const collections = { projects, posts, notes }
