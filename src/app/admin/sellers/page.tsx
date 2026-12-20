import Link from 'next/link';
import { ActionButton } from '@/components/admin/ActionButton';
import { cols } from '@/lib/db';
import { usd } from '@/lib/money';
import { requireAdmin } from '@/server/studio';

export const metadata = { title: 'Sellers' };

export default async function AdminSellers() {
  await requireAdmin();
  const c = await cols();
  const sellers = await c.sellers.find().sort({ createdAt: -1 }).toArray();
  const sales = new Map((await c.orders.aggregate<{ _id: unknown; t: number; n: number }>([{ $match: { status: 'paid' } }, { $group: { _id: '$sellerId', t: { $sum: '$totalCents' }, n: { $sum: 1 } } }]).toArray()).map((x) => [String(x._id), x]));
  const open = new Map((await c.cases.aggregate<{ _id: unknown; n: number }>([{ $match: { status: { $in: ['open', 'seller_replied'] } } }, { $group: { _id: '$sellerId', n: { $sum: 1 } } }]).toArray()).map((x) => [String(x._id), x.n]));
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-bold tracking-tight">Sellers</h1>
      <div className="grid gap-3 md:grid-cols-2">
        {sellers.map((s) => {
          const x = sales.get(String(s._id));
          return (
            <article key={String(s._id)} className="glass flex flex-col gap-2 rounded-[22px] p-5">
              <div className="flex items-center justify-between gap-2"><Link href={`/seller/${s.slug}`} className="text-lg font-bold">{s.name}</Link>{s.suspended && <span className="rounded-full bg-lose px-3 py-1 text-xs font-bold text-white">Suspended</span>}</div>
              <p className="text-sm text-slate">{s.city} · {x ? `${x.n} paid orders · ${usd(x.t, { cents: true })}` : 'No sales yet'} · {open.get(String(s._id)) ?? 0} open problems · payouts {s.payoutsReady || !process.env.STRIPE_SECRET_KEY ? 'set up' : 'not set up'}</p>
              <div><ActionButton url={`/api/admin/sellers/${s._id}`} body={{ action: s.suspended ? 'unsuspend' : 'suspend' }} label={s.suspended ? 'Lift suspension' : 'Suspend'} tone={s.suspended ? 'ghost' : 'danger'} confirm={s.suspended ? undefined : `Suspend ${s.name}? Their cards are hidden and payouts stop until you lift it.`} /></div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
