import type { MetadataRoute } from 'next';
import { indexable, siteUrl } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export default async function robots(): Promise<MetadataRoute.Robots> {
  const base = await siteUrl();
  if (!indexable()) return { rules: { userAgent: '*', disallow: '/' } };
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/studio', '/host', '/api/', '/cart', '/account', '/orders', '/notifications', '/wins', '/join', '/seller'] },
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
