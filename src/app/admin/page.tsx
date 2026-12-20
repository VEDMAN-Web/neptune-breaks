import Link from 'next/link';
import { Tip } from '@/components/Tip';
import { cols, rules } from '@/lib/db';
import { usd } from '@/lib/money';
import { requireAdmin } from '@/server/studio';

export const metadata = { title: 'Overview' };

export default async function AdminHome() {
  await requireAdmin();
  const c = await cols();
  const since = new Date(Date.now() - 30 * 86_400_000);
  const [sales, fees, live, users, newUsers, sellers, failed, r] = await Promise.all([
    c.orders.aggregate<{ t: number; n: number }>([{ $match: { status: 'paid', createdAt: { $gte: since } } }, { $group: { _id: null, t: { $sum: '$totalCents' }, n: { $sum: 1 } } }]).toArray(),
    c.payouts.aggregate<{ t: number }>([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: null, t: { $sum: '$feeCents' } } }]).toArray(),
    c.shows.find({ status: 'live' }).toArray(),
    c.users.countDocuments({}),
    c.users.countDocuments({ createdAt: { $gte: since } }),
    c.sellers.countDocuments({ suspended: { $ne: true } }),
    c.orders.countDocuments({ status: 'payment_failed' }),
    rules(),
  ]);
  const cards: Array<[string, string, string]> = [
    ['Sales, last 30 days', usd(sales[0]?.t ?? 0, { cents: true }), `${sales[0]?.n ?? 0} paid orders across all sellers, including shipping.`],
    ['Fees earned, last 30 days', usd(fees[0]?.t ?? 0, { cents: true }), `The platform fee (${r.feePercent}%) on paid orders. Change it under Fees & rules.`],
    ['People', users.toLocaleString('en-US'), `${newUsers} joined in the last 30 days.`],
    ['Active sellers', String(sellers), 'Sellers who are not suspended.'],
    ['Waiting for payment', String(failed), 'Orders where the card was declined. Buyers have 24 hours to fix it, then the wins are released.'],
  ];
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-3xl font-bold tracking-tight">Overview</h1>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map(([k, v, tip]) => <div key={k} className="glass rounded-[22px] p-5"><div className="flex items-center text-sm font-semibold text-slate">{k}<Tip text={tip} /></div><div className="num mt-1 text-3xl font-bold">{v}</div></div>)}
      </div>
      <section className="glass rounded-[22px] p-5">
        <h2 className="mb-3 text-lg font-bold">Live right now</h2>
        {live.length === 0 ? <p className="text-slate">No shows are live.</p> : (
          <ul className="flex flex-col gap-2">{live.map((s) => (
            <li key={String(s._id)} className="flex items-center gap-3 rounded-xl bg-white/60 p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {s.cover && <img src={s.cover} alt="" className="h-12 w-20 rounded-lg object-cover" />}
              <b className="flex-1 truncate">{s.title}</b>
              <Link href={`/live/${s.slug}`} className="btn btn-ghost h-9 px-3 text-sm">Watch</Link>
              <Link href={`/host/${s.slug}`} className="btn btn-dark h-9 px-3 text-sm">Moderate</Link>
            </li>
          ))}</ul>
        )}
      </section>
    </div>
  );
}
