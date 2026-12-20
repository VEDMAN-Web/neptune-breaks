import { notFound, redirect } from 'next/navigation';
import { HostConsole } from '@/components/live/HostConsole';
import { currentUser } from '@/lib/auth';
import { showBySlug } from '@/lib/queries';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Host console', robots: { index: false } };

export default async function HostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [r, u] = await Promise.all([showBySlug(slug), currentUser()]);
  if (!r) notFound();
  if (!u) redirect(`/join?mode=signin&next=/host/${slug}`);
  return <HostConsole showId={String(r.show._id)} />;
}
