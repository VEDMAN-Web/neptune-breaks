import { redirect } from 'next/navigation';
import { Shell } from '@/components/v3/Shell';
import { Notices } from '@/components/account/Notices';
import { currentUser } from '@/lib/auth';
import { cols } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Notifications' };

function ago(d: Date) {
  const m = Math.round((Date.now() - d.getTime()) / 60_000);
  if (m < 1) return 'Just now';
  if (m < 60) return `${m} min ago`;
  if (m < 1440) return `${Math.round(m / 60)} h ago`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default async function NotificationsPage() {
  const u = await currentUser();
  if (!u) redirect('/join?mode=signin&next=/notifications');
  const list = await (await cols()).notices.find({ userId: u._id }).sort({ createdAt: -1 }).limit(60).toArray();
  return (
    <Shell page="notifications">
      <div className="lg mx-auto flex max-w-[760px] flex-col gap-5 px-4 sm:px-8">
        <h1 className="text-4xl font-bold">Notifications</h1>
        <Notices items={list.map((n) => ({ id: String(n._id), kind: n.kind, title: n.title, body: n.body, href: n.href, read: !!n.readAt, when: ago(n.createdAt) }))} />
      </div>
    </Shell>
  );
}
