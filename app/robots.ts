import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.NEXT_PUBLIC_APP_URL ||
    'https://sandragilvelas.com';

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/api/merchant-feed.xml'],
        disallow: ['/api/', '/admin/'],
      },
      {
        userAgent: [
          'GPTBot',
          'ChatGPT-User',
          'PerplexityBot',
          'ClaudeBot',
          'Google-Extended',
          'Applebot-Extended',
        ],
        allow: ['/', '/llms.txt', '/catalogo', '/productos/'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
