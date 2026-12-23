import 'server-only';
import type { Metadata } from 'next';
import { getContent, type Content } from './content';

/** Search engines may index the site only when ALLOW_INDEXING=1 (production). Test servers stay hidden. */
export const indexable = () => process.env.ALLOW_INDEXING === '1';

export async function siteUrl() {
  const seo = await getContent('seo');
  return (process.env.SITE_URL || seo.siteUrl).replace(/\/$/, '');
}

/** Title, description, canonical link and share cards for a page, from the admin-edited SEO content. */
export async function pageMeta(page: string, path: string, over: { title?: string; description?: string; image?: string | null; noindex?: boolean; type?: 'website' | 'article' } = {}): Promise<Metadata> {
  const [seo, site, base] = await Promise.all([getContent('seo'), getContent('site'), siteUrl()]);
  const p = seo.pages[page];
  const title = over.title ?? p?.title ?? site.name;
  const description = over.description ?? p?.description ?? site.tagline;
  const image = over.image || p?.image || seo.defaultImage;
  const noindex = !indexable() || over.noindex || p?.noindex;
  const abs = (u: string) => (u.startsWith('http') ? u : `${base}${u.startsWith('/') ? '' : '/'}${u}`);
  return {
    // A page title from the admin is used whole on the home page and with the site name elsewhere.
    title: page === 'home' ? { absolute: title } : title,
    description,
    alternates: { canonical: abs(path) },
    robots: noindex ? { index: false, follow: false } : { index: true, follow: true, 'max-image-preview': 'large' },
    openGraph: { type: over.type ?? 'website', siteName: site.name, title, description, url: abs(path), images: image ? [{ url: abs(image), width: 1200, height: 630 }] : undefined, locale: 'en_US' },
    twitter: { card: 'summary_large_image', title, description, images: image ? [abs(image)] : undefined, site: seo.twitter || undefined },
  };
}

/** Structured data for Google, as one or more JSON-LD blocks. */
export function JsonLd({ data }: { data: object | object[] }) {
  const list = Array.isArray(data) ? data : [data];
  return <>{list.map((d, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(d).replace(/</g, '\\u003c') }} />)}</>;
}

const base = () => (process.env.SITE_URL || 'https://neptunebreaks.com').replace(/\/$/, '');

export const orgLd = (site: Content['site']) => ({
  '@context': 'https://schema.org', '@type': 'Organization', name: site.name, url: base(), logo: `${base()}/brand/icon-512.png`,
  email: site.contactEmail || undefined, sameAs: site.social.map((s) => s.href).filter((h) => h.startsWith('http')),
});
export const siteLd = (site: Content['site']) => ({
  '@context': 'https://schema.org', '@type': 'WebSite', name: site.name, url: base(),
  potentialAction: { '@type': 'SearchAction', target: `${base()}/shop?q={search_term_string}`, 'query-input': 'required name=search_term_string' },
});
export const faqLd = (faqs: { q: string; a: string }[]) => ({
  '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
});
export const eventLd = (s: { slug: string; title: string; startsAt: Date; status: string; sellerName: string; cover: string | null }, site: Content['site']) => ({
  '@context': 'https://schema.org', '@type': 'Event', name: s.title, startDate: s.startsAt.toISOString(),
  eventStatus: 'https://schema.org/EventScheduled', eventAttendanceMode: 'https://schema.org/OnlineEventAttendanceMode',
  location: { '@type': 'VirtualLocation', url: `${base()}/show/${s.slug}` },
  image: s.cover ? [`${base()}${s.cover}`] : undefined,
  organizer: { '@type': 'Organization', name: s.sellerName || site.name, url: base() },
  isAccessibleForFree: true,
  offers: { '@type': 'Offer', url: `${base()}/show/${s.slug}`, price: 0, priceCurrency: 'USD', availability: 'https://schema.org/InStock' },
});
export const productLd = (l: { slug: string; title: string; description: string; priceCents: number; photos: string[]; grade: string; status: string; player: string; set: string; year: number }, sellerName: string) => ({
  '@context': 'https://schema.org', '@type': 'Product', name: l.title, description: l.description || `${l.year} ${l.set} ${l.player}, ${l.grade}`,
  image: l.photos.map((p) => `${base()}${p}`), sku: l.slug, category: 'Sports trading cards',
  offers: { '@type': 'Offer', url: `${base()}/card/${l.slug}`, priceCurrency: 'USD', price: (l.priceCents / 100).toFixed(2), itemCondition: 'https://schema.org/UsedCondition', availability: l.status === 'active' ? 'https://schema.org/InStock' : 'https://schema.org/SoldOut', seller: { '@type': 'Organization', name: sellerName } },
});
export const breadcrumbLd = (items: { name: string; path: string }[]) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: `${base()}${it.path}` })),
});
export const itemListLd = (items: { name: string; path: string }[]) => ({
  '@context': 'https://schema.org', '@type': 'ItemList', itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, url: `${base()}${it.path}` })),
});
export const articleLd = (a: { title: string; description: string; path: string; image: string }, site: Content['site']) => ({
  '@context': 'https://schema.org', '@type': 'Article', headline: a.title, description: a.description, image: [`${base()}${a.image}`], mainEntityOfPage: `${base()}${a.path}`,
  author: { '@type': 'Organization', name: site.name, url: base() }, publisher: { '@type': 'Organization', name: site.name, url: base(), logo: `${base()}/brand/icon-512.png` },
});
