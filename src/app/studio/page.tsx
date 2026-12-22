import Link from 'next/link';
import { Tip } from '@/components/Tip';
import { cols, rules } from '@/lib/db';
import { usd } from '@/lib/money';
import { showWhen } from '@/lib/time';
import { requireSeller } from '@/server/studio';

export const metadata = { title: 'Overview' };

export default async function StudioHome() {
  const seller = await requireSeller();
  const c = await cols();
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
  const [sales, toShip, shows, active, waiting, r] = await Promise.all([
    c.orders.aggregate<{ total: number; n: number }>([{ $match: { sellerId: seller._id, status: 'paid', createdAt: { $gte: monthStart } } }, { $group: { _id: null, total: { $sum: '$totalCents' }, n: { $sum: 1 } } }]).toArray(),
    c.orders.countDocuments({ sellerId: seller._id, status: 'paid', fulfilment: { $in: ['unfulfilled', 'packed'] }, shipsWith: null }),
    c.shows.find({ sellerId: seller._id, status: { $ne: 'ended' } }).sort({ startsAt: 1 }).limit(4).toArray(),
    c.listings.countDocuments({ sellerId: seller._id, status: 'active' }),
    c.payouts.aggregate<{ total: number }>([{ $match: { sellerId: seller._id, status: { $in: ['waiting', 'ready'] } } }, { $group: { _id: null, total: { $sum: { $subtract: ['$netCents', '$refundCents'] } } } }]).toArray(),
    rules(),
  ]);
  const stats: Array<[string, string, string]> = [
    ['Sales this month', usd(sales[0]?.total ?? 0, { cents: true }), `${sales[0]?.n ?? 0} paid orders, before the platform fee.`],
    ['Orders to ship', String(toShip), 'Paid orders you still need to pack and ship. Ship within 3 business days.'],
    ['Cards for sale', String(active), 'Cards in your shop that buyers can buy now.'],
    ['Coming to you', usd(waiting[0]?.total ?? 0, { cents: true }), `Money from paid orders. It is sent ${r.payoutHoldDays} days after delivery, minus the ${r.feePercent}% platform fee.`],
  ];
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-3xl font-bold">Hi, {seller.name}</h1>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(([k, v, tip]) => (
          <div key={k} className="glass rounded-[22px] p-5">
            <div className="flex items-center text-sm font-semibold text-slate">{k}<Tip text={tip} /></div>
            <div className="num mt-1 text-3xl font-bold">{v}</div>
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="glass min-w-0 rounded-[22px] p-5">
          <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-bold">Your next shows</h2><Link href="/studio/shows/new" className="btn gold h-10 px-4 text-sm font-bold">+ Plan a show</Link></div>
          {shows.length === 0 ? <p className="text-slate">No shows planned yet.</p> : (
            <ul className="flex flex-col gap-2">{shows.map((s) => (
              <li key={String(s._id)} className="flex items-center gap-3 rounded-xl bg-card/60 p-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {s.cover ? <img src={s.cover} alt="" className="h-12 w-16 shrink-0 rounded-lg object-cover sm:w-20" /> : <span className="h-12 w-20 rounded-lg" style={{ background: s.art }} />}
                <span className="min-w-0 flex-1"><b className="block truncate">{s.title}</b><span className="text-sm text-slate">{showWhen(s.startsAt, s.status)}</span></span>
                <Link href={`/host/${s.slug}`} className="btn btn-dark h-9 shrink-0 px-3 text-xs">{s.status === 'live' ? 'Open console' : 'Host console'}</Link>
              </li>
            ))}</ul>
          )}
        </section>
        <section className="glass flex min-w-0 flex-col gap-3 rounded-[22px] p-5">
          <h2 className="text-lg font-bold">Quick start</h2>
          {[['/studio/listings/new', 'List a card', 'Photos, grade and price. Takes a minute.'], ['/studio/orders', 'Ship orders', 'Pack, add tracking, done.'], ['/studio/payouts', 'Payouts', seller.payoutsReady || !process.env.STRIPE_SECRET_KEY ? 'Your payout setup is done.' : 'Finish bank details with Stripe to get paid.']].map(([href, t, sub]) => (
            <Link key={href} href={href} className="lift flex items-center justify-between gap-3 rounded-xl bg-card/70 p-4"><span><b>{t}</b><br /><span className="text-sm text-slate">{sub}</span></span><span className="text-violet">→</span></Link>
          ))}
        </section>
      </div>
    </div>
  );
}
