import { profile } from './profile'
import { SITE_ORIGIN } from './site-routes'

/** schema.org Person markup for the public site. */
export function personJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: profile.name,
    url: SITE_ORIGIN,
    email: profile.email,
    jobTitle: profile.role,
    description: profile.description,
    sameAs: [`https://github.com/${profile.github}`, `https://x.com/${profile.twitter}`],
  }
}
