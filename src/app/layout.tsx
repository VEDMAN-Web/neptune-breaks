import './globals.css';
import './v3.css';
import './v3-app.css';
import type { Metadata, Viewport } from 'next';
import { getContent } from '@/lib/content';
import { indexable, siteUrl } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const [seo, site, base] = await Promise.all([getContent('seo'), getContent('site'), siteUrl()]);
  return {
    metadataBase: new URL(base),
    title: { default: seo.pages.home?.title ?? site.name, template: seo.titleTemplate.includes('%s') ? seo.titleTemplate : `%s | ${site.name}` },
    description: seo.pages.home?.description ?? site.tagline,
    applicationName: site.name,
    robots: indexable() ? undefined : { index: false, follow: false },
    formatDetection: { telephone: false },
    appleWebApp: { title: site.name },
  };
}
export async function generateViewport(): Promise<Viewport> {
  const { theme } = await getContent('site');
  return { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: theme === 'dark' ? '#070B1C' : '#FFFFFF' };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // The admin picks light or dark for the whole site; there is no visitor switch.
  const { theme } = await getContent('site');
  return (
    <html lang="en" data-theme={theme === 'dark' ? 'dark' : 'light'} suppressHydrationWarning>
      {/* Marks that JavaScript runs, so scroll-reveal may hide sections until they come into view. */}
      <head><script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} /></head>
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
