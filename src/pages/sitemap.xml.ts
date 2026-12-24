import type { APIRoute } from 'astro'
import { getCollection } from 'astro:content'
import { projectSlug } from '../os/fs/tree'
import { SITE_ORIGIN } from '../lib/site-routes'

export const GET: APIRoute = async () => {
  const projects = await getCollection('projects')
  const urls = [
    '/',
    '/resume',
    '/terminal',
    ...projects.map((entry) => `/projects/${projectSlug(entry.data.title)}`),
  ]
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((path) => `  <url><loc>${SITE_ORIGIN}${path === '/' ? '/' : path}</loc></url>`).join('\n')}
</urlset>
`
  return new Response(body, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  })
}
