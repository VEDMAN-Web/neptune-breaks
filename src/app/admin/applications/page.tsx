import { ActionButton } from '@/components/admin/ActionButton';
import { cols } from '@/lib/db';
import { requireAdmin } from '@/server/studio';

export const metadata = { title: 'Seller applications' };

export default async function Applications() {
  await requireAdmin();
  const c = await cols();
  const apps = await c.applications.find({ agreedAt: { $gt: new Date(0) } }).sort({ status: 1, createdAt: -1 }).limit(60).toArray();
  const users = new Map((await c.users.find({ _id: { $in: apps.map((a) => a.userId) } }).toArray()).map((u) => [String(u._id), u]));
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-bold tracking-tight">Seller applications</h1>
      {apps.length === 0 && <p className="glass rounded-[22px] p-6 text-slate">No applications yet.</p>}
      {apps.map((a) => {
        const u = users.get(String(a.userId));
        return (
          <article key={String(a._id)} className="glass flex flex-col gap-2 rounded-[22px] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <b className="text-lg">{a.businessName}</b>
              <span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${a.status === 'pending' ? 'bg-[#FFF0BF]' : a.status === 'approved' ? 'bg-[#DDF6EF] text-teal-ink' : 'bg-[#FFE8EC] text-lose'}`}>{a.status}</span>
            </div>
            <p className="text-sm text-slate">{a.city} · {u?.username} · {u?.email} · applied {a.createdAt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · Stripe {a.payoutsReady ? 'done ✓' : 'not finished'}</p>
            <p className="text-[15px]">{a.bio}</p>
            {a.experience && <p className="text-sm"><b>Experience:</b> {a.experience}</p>}
            {a.links && <p className="break-all text-sm"><b>Links:</b> {a.links}</p>}
            {a.note && <p className="text-sm text-slate">Note: {a.note}</p>}
            {a.status === 'pending' && (
              <div className="flex flex-wrap gap-2 pt-1">
                <ActionButton url={`/api/admin/applications/${a._id}`} body={{ decision: 'approve' }} label="Approve" tone="gold" confirm={`Approve ${a.businessName} as a seller?`} />
                <ActionButton url={`/api/admin/applications/${a._id}`} body={{ decision: 'reject' }} label="Turn down" tone="ghost" prompt="Why? (the applicant sees this)" />
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
}
