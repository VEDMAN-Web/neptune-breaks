import type { MetadataRoute } from 'next';
import { getContent } from '@/lib/content';

export const dynamic = 'force-dynamic';

/** What a phone shows when someone adds the site to the home screen. */
export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const site = await getContent('site');
  const color = site.theme === 'dark' ? '#070B1C' : '#FFFFFF';
  return {
    name: site.name, short_name: site.name, description: site.tagline, start_url: '/', display: 'standalone',
    background_color: color, theme_color: color,
    icons: [
      { src: '/brand/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/brand/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/brand/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
