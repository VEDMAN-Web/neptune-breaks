import type { MetadataRoute } from 'next';
import { cols } from '@/lib/db';
import { siteUrl } from '@/lib/seo';
import { getContent } from '@/lib/content';

export const dynamic = 'force-dynamic';

/** Every public page: home, shop, rules, selling, each show and each card for sale. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = await siteUrl();
  const c = await cols();
  const [shows, listings, sellers, sports] = await Promise.all([
    c.shows.find({ status: { $in: ['live', 'scheduled'] } }, { projection: { slug: 1, startsAt: 1, createdAt: 1 } }).toArray(),
    c.listings.find({ status: 'active' }, { projection: { slug: 1, createdAt: 1, photos: 1 } }).toArray(),
    c.sellers.find({ suspended: { $ne: true } }, { projection: { slug: 1 } }).toArray(),
    getContent('shopSports'),
  ]);
  const now = new Date();
  return [
    { url: `${base}/`, lastModified: now, changeFrequency: 'hourly', priority: 1 },
    { url: `${base}/shop`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    ...Object.keys(sports).map((k) => ({ url: `${base}/shop/${k}`, lastModified: now, changeFrequency: 'daily' as const, priority: 0.8 })),
    { url: `${base}/breaks`, lastModified: now, changeFrequency: 'hourly', priority: 0.9 },
    { url: `${base}/how-card-breaks-work`, changeFrequency: 'monthly', priority: 0.7 },
    ...sellers.map((s) => ({ url: `${base}/seller/${s.slug}`, changeFrequency: 'weekly' as const, priority: 0.5 })),
    { url: `${base}/rules`, changeFrequency: 'monthly', priority: 0.4 },
    { url: `${base}/sell`, changeFrequency: 'monthly', priority: 0.5 },
    ...shows.map((s) => ({ url: `${base}/show/${s.slug}`, lastModified: s.createdAt, changeFrequency: 'hourly' as const, priority: 0.8 })),
    ...listings.map((l) => ({ url: `${base}/card/${l.slug}`, lastModified: l.createdAt, changeFrequency: 'weekly' as const, priority: 0.7, images: l.photos.slice(0, 1).map((p) => `${base}${p}`) })),
  ];
}
