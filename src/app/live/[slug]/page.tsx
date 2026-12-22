import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { showBySlug } from '@/lib/queries';
import { cols } from '@/lib/db';
import { pageMeta } from '@/lib/seo';
import { Shell } from '@/components/v3/Shell';
import { LiveRoomV3 } from '@/components/v3/live/LiveRoomV3';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const r = await showBySlug((await params).slug);
  if (!r) return {};
  return pageMeta('live', `/live/${r.show.slug}`, { title: `Watch live: ${r.show.title}`, description: `Watch ${r.show.title} live for free. Bid on a team in one tap and keep every card pulled for it.`, image: r.show.cover ?? null });
}

export default async function LivePage({ params }: { params: Promise<{ slug: string }> }) {
  const r = await showBySlug((await params).slug);
  if (!r) notFound();
  const listings = await (await cols()).listings.find({ sellerId: r.show.sellerId, status: 'active', 'photos.0': { $exists: true } }).sort({ priceCents: -1 }).limit(3).toArray();
  const photos = listings.length ? listings.map((l) => l.photos[0]) : r.show.cover ? [r.show.cover] : [];
  return (
    <Shell active="Live" page="live" footer={false}>
      <LiveRoomV3 showId={String(r.show._id)} slug={r.show.slug} photos={photos} />
    </Shell>
  );
}
