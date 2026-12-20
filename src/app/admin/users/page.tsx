import type { Filter } from 'mongodb';
import { ActionButton } from '@/components/admin/ActionButton';
import { cols, type User } from '@/lib/db';
import { usd } from '@/lib/money';
import { requireAdmin } from '@/server/studio';

export const metadata = { title: 'Users' };
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export default async function Users({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const me = await requireAdmin();
  const q = ((await searchParams).q ?? '').trim().slice(0, 60);
  const c = await cols();
  const filter: Filter<User> = q ? { $or: [{ email: { $regex: esc(q), $options: 'i' } }, { username: { $regex: esc(q), $options: 'i' } }] } : {};
  const users = await c.users.find(filter).sort({ createdAt: -1 }).limit(50).toArray();
  const spent = new Map((await c.orders.aggregate<{ _id: unknown; t: number; n: number }>([{ $match: { buyerId: { $in: users.map((u) => u._id) }, status: 'paid' } }, { $group: { _id: '$buyerId', t: { $sum: '$totalCents' }, n: { $sum: 1 } } }]).toArray()).map((x) => [String(x._id), x]));
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-bold tracking-tight">Users</h1>
      <form className="flex max-w-md gap-2"><label htmlFor="uq" className="sr-only">Search users</label><input id="uq" name="q" defaultValue={q} className="field flex-1" placeholder="Email or username" /><button className="btn btn-dark h-[50px]">Search</button></form>
      <div className="glass overflow-x-auto rounded-[22px] p-2">
        <table className="w-full min-w-[760px] text-sm">
          <thead><tr className="text-left text-slate"><th className="p-3">User</th><th className="p-3">Role</th><th className="p-3 text-right">Paid orders</th><th className="p-3">Limit</th><th className="p-3">Status</th><th className="p-3">Actions</th></tr></thead>
          <tbody>{users.map((u) => {
            const s = spent.get(String(u._id));
            const self = u._id.equals(me._id);
            return (
              <tr key={String(u._id)} className="border-t border-ink/5 align-top">
                <td className="p-3"><b>{u.username ?? '—'}</b><br /><span className="text-slate">{u.email}</span></td>
                <td className="p-3 capitalize">{u.role}</td>
                <td className="num p-3 text-right">{s ? `${s.n} · ${usd(s.t, { cents: true })}` : '0'}</td>
                <td className="num p-3">{u.spendLimitCents == null ? 'None' : usd(u.spendLimitCents)}</td>
                <td className="p-3">{u.banned ? <b className="text-lose">Banned</b> : u.muted ? <b className="text-warn">Muted</b> : 'OK'}</td>
                <td className="p-3">{!self && <div className="flex flex-wrap gap-1.5">
                  {u.spendLimitCents != null && <ActionButton url={`/api/admin/users/${u._id}`} body={{ action: 'lift_limit' }} label="Lift limit" />}
                  <ActionButton url={`/api/admin/users/${u._id}`} body={{ action: u.muted ? 'unmute' : 'mute' }} label={u.muted ? 'Unmute' : 'Mute'} />
                  <ActionButton url={`/api/admin/users/${u._id}`} body={{ action: u.banned ? 'unban' : 'ban' }} label={u.banned ? 'Unban' : 'Ban'} tone={u.banned ? 'ghost' : 'danger'} confirm={u.banned ? undefined : `Ban ${u.email}? They are signed out and can’t sign in again.`} />
                </div>}</td>
              </tr>
            );
          })}</tbody>
        </table>
      </div>
    </div>
  );
}
