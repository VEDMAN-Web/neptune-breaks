import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { LiveRoom } from '@/components/live/LiveRoom';
import { showBySlug } from '@/lib/queries';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const r = await showBySlug((await params).slug);
  return r ? { title: `Live · ${r.show.title}` } : {};
}

export default async function LivePage({ params }: { params: Promise<{ slug: string }> }) {
  const r = await showBySlug((await params).slug);
  if (!r) notFound();
  return <LiveRoom showId={String(r.show._id)} art={r.show.art} cover={r.show.cover ?? null} />;
}
