import { permanentRedirect } from 'next/navigation';
import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import { getContent } from '@/lib/content';
import { ShopView, type SP } from '@/components/v3/shop/ShopView';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ searchParams }: { searchParams: Promise<SP> }): Promise<Metadata> {
  const sp = await searchParams;
  // Filtered and searched views point search engines at the main shop page.
  const filtered = Object.keys(sp).some((k) => k !== 'page');
  return pageMeta('shop', sp.page && sp.page !== '1' && !filtered ? `/shop?page=${sp.page}` : '/shop', { noindex: filtered });
}

export default async function Shop({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const sports = await getContent('shopSports');
  const slug = Object.keys(sports).find((k) => sports[k].sport === sp.sport);
  if (slug) {
    const qs = new URLSearchParams(Object.entries(sp).filter(([k, v]) => k !== 'sport' && v) as [string, string][]).toString();
    permanentRedirect(`/shop/${slug}${qs ? `?${qs}` : ''}`);
  }
  return <ShopView sp={sp} />;
}
