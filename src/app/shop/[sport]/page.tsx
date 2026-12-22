import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import { getContent } from '@/lib/content';
import { ShopView, type SP } from '@/components/v3/shop/ShopView';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ sport: string }>; searchParams: Promise<SP> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ sport }, sp, sports] = await Promise.all([params, searchParams, getContent('shopSports')]);
  const s = Object.hasOwn(sports, sport) ? sports[sport] : null;
  if (!s) return {};
  const filtered = Object.keys(sp).some((k) => k !== 'page');
  return pageMeta('shop', `/shop/${sport}${sp.page && sp.page !== '1' && !filtered ? `?page=${sp.page}` : ''}`, { title: s.seoTitle, description: s.seoText, noindex: filtered });
}

export default async function SportShop({ params, searchParams }: Props) {
  const [{ sport }, sp, sports] = await Promise.all([params, searchParams, getContent('shopSports')]);
  if (!Object.hasOwn(sports, sport)) notFound();
  return <ShopView sp={{ ...sp, sport: undefined }} sportSlug={sport} />;
}
