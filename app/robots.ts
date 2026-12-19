import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: ['/', '/privacy', '/terms'],
      disallow: ['/app/', '/api/', '/auth/callback'],
    },
    sitemap: 'https://paisasave.online/sitemap.xml',
  };
}
