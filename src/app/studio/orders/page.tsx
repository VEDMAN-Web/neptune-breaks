import Link from 'next/link';
import { Tip } from '@/components/Tip';
import { OrderActions } from '@/components/studio/OrderActions';
import { cols } from '@/lib/db';
import { usd } from '@/lib/money';
import { requireSeller } from '@/server/studio';

export const metadata = { title: 'Orders to ship' };

export default async function StudioOrders({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const seller = await requireSeller();
  const tab = (await searchParams).tab === 'done' ? 'done' : 'todo';
  const c = await cols();
  const filter = tab === 'todo'
    ? { sellerId: seller._id, status: 'paid' as const, fulfilment: { $in: ['unfulfilled', 'packed', 'shipped'] as Array<'unfulfilled' | 'packed' | 'shipped'> }, shipsWith: null }
    : { sellerId: seller._id, $or: [{ fulfilment: 'delivered' as const }, { status: { $in: ['payment_failed', 'canceled'] as Array<'payment_failed' | 'canceled'> } }] };
  const orders = await c.orders.find(filter).sort({ createdAt: 1 }).limit(100).toArray();
  const riders = await c.orders.find({ shipsWith: { $in: orders.map((o) => o._id) } }).toArray();
  const buyers = new Map((await c.users.find({ _id: { $in: orders.map((o) => o.buyerId) } }).project<{ _id: import('mongodb').ObjectId; username: string | null; email: string }>({ username: 1, email: 1 }).toArray()).map((u) => [String(u._id), u.username ?? u.email]));
  const label: Record<string, string> = { unfulfilled: 'To pack', packed: 'Packed', shipped: 'Shipped', delivered: 'Delivered' };
  return (
    <div className="flex flex-col gap-4">
      <h1 className="flex items-center text-3xl font-bold tracking-tight">Orders to ship<Tip text="Each buyer gets one box per show. Store cards bought from you while they had a show box open are listed inside that box, so pack them together." /></h1>
      <nav className="flex gap-2">{([['todo', 'To do'], ['done', 'Done & unpaid']] as const).map(([k, l]) => <Link key={k} href={`/studio/orders?tab=${k}`} className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === k ? 'bg-ink text-white' : 'bg-white/70'}`}>{l}</Link>)}</nav>
      {orders.length === 0 && <p className="glass rounded-[22px] p-6 text-slate">{tab === 'todo' ? 'All caught up. Nothing to ship.' : 'Nothing here yet.'}</p>}
      {orders.map((o) => {
        const extra = riders.filter((r) => r.shipsWith?.equals(o._id));
        return (
          <article key={String(o._id)} className="glass flex flex-col gap-3 rounded-[22px] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span><b className="num">{o.number}</b> · {buyers.get(String(o.buyerId))} · <span className="text-slate">{o.kind === 'shop' ? 'Shop order' : 'Show wins'}</span></span>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${o.status !== 'paid' ? 'bg-[#FFE8EC] text-lose' : o.fulfilment === 'delivered' ? 'bg-[#DDF6EF] text-teal-ink' : 'bg-[#EEEAFF] text-violet-ink'}`}>{o.status === 'paid' ? label[o.fulfilment ?? 'unfulfilled'] : o.status === 'canceled' ? 'Not paid · released' : 'Waiting for payment, do not ship'}</span>
            </div>
            <ul className="text-sm">{[...o.lines, ...extra.flatMap((x) => x.lines.map((l) => ({ ...l, name: `${l.name} (shop order ${x.number})` })))].map((l) => <li key={String(l.itemId)} className="flex justify-between py-0.5"><span>• {l.name}</span><span className="num">{usd(l.cents)}</span></li>)}</ul>
            {o.tracking && <p className="text-sm text-slate">{o.tracking.carrier} {o.tracking.number}</p>}
            {o.status === 'paid' && o.fulfilment !== 'delivered' && <OrderActions id={String(o._id)} fulfilment={o.fulfilment ?? 'unfulfilled'} />}
          </article>
        );
      })}
    </div>
  );
}
