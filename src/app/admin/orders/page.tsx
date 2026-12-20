import Link from 'next/link';
import type { Filter } from 'mongodb';
import { cols, type Order } from '@/lib/db';
import { usd } from '@/lib/money';
import { requireAdmin } from '@/server/studio';

export const metadata = { title: 'Orders' };

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ q?: string; status?: string }> }) {
  await requireAdmin();
  const sp = await searchParams;
  const q = (sp.q ?? '').trim().toUpperCase();
  const filter: Filter<Order> = {};
  if (q) filter.number = q;
  if (sp.status === 'failed') filter.status = 'payment_failed';
  if (sp.status === 'unshipped') { filter.status = 'paid'; filter.fulfilment = { $in: ['unfulfilled', 'packed'] }; }
  const c = await cols();
  const orders = await c.orders.find(filter).sort({ createdAt: -1 }).limit(100).toArray();
  const [buyers, sellers] = await Promise.all([
    c.users.find({ _id: { $in: orders.map((o) => o.buyerId) } }).toArray().then((l) => new Map(l.map((u) => [String(u._id), u.username ?? u.email]))),
    c.sellers.find({ _id: { $in: orders.map((o) => o.sellerId) } }).toArray().then((l) => new Map(l.map((s) => [String(s._id), s.name]))),
  ]);
  const chip = (on: boolean) => `rounded-full px-4 py-2 text-sm font-semibold ${on ? 'bg-ink text-white' : 'bg-white/70'}`;
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-3xl font-bold tracking-tight">Orders</h1>
      <div className="flex flex-wrap items-center gap-2">
        <Link href="/admin/orders" className={chip(!sp.status)}>All</Link>
        <Link href="/admin/orders?status=unshipped" className={chip(sp.status === 'unshipped')}>Not shipped</Link>
        <Link href="/admin/orders?status=failed" className={chip(sp.status === 'failed')}>Payment failed</Link>
        <form className="ml-auto flex gap-2"><label htmlFor="oq" className="sr-only">Order number</label><input id="oq" name="q" defaultValue={q} className="field h-10 w-44" placeholder="NB-XXXXXX" /><button className="btn btn-dark h-10">Find</button></form>
      </div>
      <div className="glass overflow-x-auto rounded-[22px] p-2">
        <table className="w-full min-w-[760px] text-sm">
          <thead><tr className="text-left text-slate"><th className="p-3">Order</th><th className="p-3">Date</th><th className="p-3">Buyer</th><th className="p-3">Seller</th><th className="p-3 text-right">Total</th><th className="p-3">Payment</th><th className="p-3">Shipping</th></tr></thead>
          <tbody>{orders.map((o) => (
            <tr key={String(o._id)} className="border-t border-ink/5">
              <td className="num p-3 font-semibold">{o.number}<br /><span className="font-normal text-slate">{o.kind === 'shop' ? 'Shop' : 'Show'}</span></td>
              <td className="p-3">{o.createdAt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</td>
              <td className="p-3">{buyers.get(String(o.buyerId))}</td>
              <td className="p-3">{sellers.get(String(o.sellerId))}</td>
              <td className="num p-3 text-right">{usd(o.totalCents, { cents: true })}</td>
              <td className="p-3">{o.status === 'paid' ? 'Paid' : o.status === 'canceled' ? 'Released' : <b className="text-lose">Failed</b>}</td>
              <td className="p-3 capitalize">{o.fulfilment ?? 'unfulfilled'}{o.tracking ? ` · ${o.tracking.carrier}` : ''}</td>
            </tr>
          ))}</tbody>
        </table>
        {orders.length === 0 && <p className="p-4 text-slate">No orders found.</p>}
      </div>
    </div>
  );
}
