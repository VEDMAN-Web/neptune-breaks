import Link from 'next/link';
import { Tip } from '@/components/Tip';
import { ActionButton } from '@/components/admin/ActionButton';
import { cols } from '@/lib/db';
import { requireAdmin } from '@/server/studio';

export const metadata = { title: 'Chat reports' };

export default async function Moderation() {
  await requireAdmin();
  const c = await cols();
  const list = await c.chat.find({ 'reportedBy.0': { $exists: true }, reviewed: { $ne: true } }).sort({ at: -1 }).limit(100).toArray();
  const shows = new Map((await c.shows.find({ _id: { $in: list.map((m) => m.showId) } }).toArray()).map((s) => [String(s._id), s]));
  return (
    <div className="flex flex-col gap-4">
      <h1 className="flex items-center text-3xl font-bold tracking-tight">Chat reports<Tip text="Messages viewers reported in live chat. Remove hides it for everyone. Remove + mute also stops that person from chatting (they can still watch and bid)." /></h1>
      {list.length === 0 && <p className="glass rounded-[22px] p-6 text-slate">Nothing reported. All quiet.</p>}
      {list.map((m) => {
        const s = shows.get(String(m.showId));
        return (
          <article key={String(m._id)} className="glass flex flex-wrap items-center gap-3 rounded-[22px] p-4">
            <div className="min-w-0 flex-[1_1_300px]"><p><b>{m.name}:</b> {m.text}</p><p className="text-xs text-slate">{m.reportedBy?.length} report(s) · {s ? <Link className="text-violet" href={`/live/${s.slug}`}>{s.title}</Link> : 'show'} · {m.at.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</p></div>
            <div className="flex flex-wrap gap-2">
              <ActionButton url={`/api/admin/moderation/${m._id}`} body={{ action: 'remove' }} label="Remove" />
              <ActionButton url={`/api/admin/moderation/${m._id}`} body={{ action: 'remove_mute' }} label="Remove + mute" tone="danger" confirm={`Remove this message and mute ${m.name}?`} />
              <ActionButton url={`/api/admin/moderation/${m._id}`} body={{ action: 'dismiss' }} label="It’s fine" />
            </div>
          </article>
        );
      })}
    </div>
  );
}
