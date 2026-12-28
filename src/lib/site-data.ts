import { getCollection } from 'astro:content'
import type { SiteData } from './site-types'
import { profile } from './profile'

export { profile }

export async function getSiteData(): Promise<SiteData> {
  const [projectEntries, postEntries, noteEntries] = await Promise.all([
    getCollection('projects'),
    getCollection('posts'),
    getCollection('notes'),
  ])

  const projects = projectEntries
    .sort((a, b) => a.data.order - b.data.order)
    .map(({ data, body }) => ({ ...data, body: body ?? '' }))
  const garden = [
    ...postEntries
      .filter((entry) => !entry.data.draft)
      .map((entry) => ({
        slug: entry.id.replace(/\.md$/, ''),
        title: entry.data.title,
        date: entry.data.date.toISOString().slice(0, 10),
        tags: entry.data.tags,
        type: 'post' as const,
        body: entry.body ?? '',
      })),
    ...noteEntries
      .filter((entry) => !entry.data.draft)
      .map((entry) => ({
        slug: entry.id.replace(/\.md$/, ''),
        title: entry.data.title,
        date: entry.data.date.toISOString().slice(0, 10),
        tags: entry.data.tags,
        type: 'note' as const,
        body: entry.body ?? '',
      })),
  ].sort((a, b) => b.date.localeCompare(a.date))

  return {
    about: `  ${profile.name}\n\n  ${profile.bio}`,
    skills: [
      { category: 'AI / LLM / Agents', items: ['Agent runtime', 'Agent harness', 'Evaluation', 'RAG'] },
      { category: 'Software', items: ['Python', 'FastAPI', 'TypeScript', 'React', 'Docker', 'Linux'] },
      { category: 'Desktop & mobile', items: ['SwiftUI', 'Tauri', 'Electron', 'macOS', 'iOS'] },
    ],
    projects,
    garden,
    contact: { email: profile.email, github: profile.github, twitter: profile.twitter },
    resume: `  ${profile.name}\n  AI Application Engineer | AI Agents / LLM Applications / Full-Stack Development\n\n  SUMMARY\n  ───────\n  Software engineer with 4 years of experience across AI agent / LLM applications, backend services, and production bioinformatics workflows.\n\n  EXPERIENCE\n  ──────────\n  BGI Genomics — Software Development Engineer (Jul 2022 – Oct 2026)\n\n  SELECTED PROJECTS\n  ─────────────────\n${projects
      .filter((project) => project.featuredOrder !== undefined)
      .sort((a, b) => (a.featuredOrder ?? 99) - (b.featuredOrder ?? 99))
      .map((project) => `  ${project.title} — ${project.description}`)
      .join('\n')}\n\n  AWARDS & EDUCATION\n  ──────────────────\n  Alibaba Cloud Tianchi, 1st World Scientific Intelligence Competition — Champion and Innovation Award, Life Science track (2023)\n  Co-author, Human Genomics (2024)\n  DOI: 10.1186/s40246-024-00666-w\n  South China Agricultural University — Molecular Biology, B.S. & M.S.`,
  }
}
