import Link from 'next/link';
import { redirect } from 'next/navigation';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { Blobs } from '@/components/Blobs';
import { RetryPayment } from '@/components/account/Actions';
import { currentUser } from '@/lib/auth';
import { cols } from '@/lib/db';
import { usd } from '@/lib/money';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Your wins & orders' };

export default async function Wins() {
  const u = await currentUser();
  if (!u) redirect('/join?mode=signin&next=/wins');
  const c = await cols();
  const [pending, orders] = await Promise.all([
    c.items.find({ winnerId: u._id, orderId: null, status: 'sold' }).sort({ createdAt: -1 }).toArray(),
    c.orders.find({ buyerId: u._id }).sort({ createdAt: -1 }).limit(30).toArray(),
  ]);
  const shows = new Map((await c.shows.find({ _id: { $in: [...pending.map((i) => i.showId), ...orders.map((o) => o.showId)] } }).toArray()).map((s) => [String(s._id), s]));
  const pendingTotal = pending.reduce((a, i) => a + (i.finalCents ?? 0), 0);
  const card = u.card ? `${u.card.brand} ending ${u.card.last4}` : null;

  return (
    <div className="relative min-h-screen overflow-hidden">
      <Blobs />
      <div className="relative mx-auto flex max-w-[960px] flex-col gap-6 px-4 pt-4 sm:px-8">
        <SiteHeader />
        <h1 className="text-4xl font-bold tracking-tight">Your wins &amp; orders</h1>

        {orders.filter((o) => o.status === 'payment_failed').map((o) => (
          <div key={String(o._id)} role="alert" className="pop flex flex-col gap-3 rounded-[22px] border-[1.5px] border-[#F3A6B4] bg-[#FFE8EC] p-5">
            <div><b className="text-lose">{o.failReason ?? 'Payment failed'}</b> for {shows.get(String(o.showId))?.title} ({usd(o.totalCents, { cents: true })}).</div>
            <div className="text-sm">Pay by <b>{o.payDueAt?.toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' })}</b> to keep these wins. Change your card, then pay.</div>
            <div className="flex flex-wrap gap-2">
              <Link href="/account#card" className="btn btn-ghost h-12">Change card</Link>
              <div className="min-w-[220px] flex-1"><RetryPayment orderId={String(o._id)} label={`Pay ${usd(o.totalCents, { cents: true })}${card ? ` with ${card}` : ''}`} /></div>
            </div>
          </div>
        ))}

        {pending.length > 0 && (
          <section className="glass rounded-[24px] p-5">
            <div className="mb-1 font-bold">Live now · charged when the show ends</div>
            <ul className="divide-y divide-ink/5">
              {pending.map((i) => (
                <li key={String(i._id)} className="flex items-center justify-between gap-3 py-2.5"><span><b className="font-semibold">{i.name}</b><br /><span className="text-sm text-slate">{shows.get(String(i.showId))?.title}</span></span><span className="num text-lg font-bold">{usd(i.finalCents ?? 0)}</span></li>
              ))}
            </ul>
            <div className="mt-2 flex justify-between border-t border-ink/10 pt-3 font-semibold"><span>So far</span><span className="num">{usd(pendingTotal)} + shipping</span></div>
          </section>
        )}

        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-bold">Past shows</h2>
          {orders.length === 0 && pending.length === 0 && <p className="text-slate">No wins yet. <Link className="font-semibold text-violet" href="/#next">Find a show →</Link></p>}
          {orders.map((o) => (
            <div key={String(o._id)} className="glass rounded-[22px] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link href={`/orders/${o.number}`} className="flex min-w-0 items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={shows.get(String(o.showId))?.cover ?? '/img/site/box-summit.webp'} alt="" className="h-12 w-20 shrink-0 rounded-lg object-cover" loading="lazy" />
                  <span className="min-w-0"><b className="num">{o.number}</b><br /><span className="text-sm text-slate">{o.kind === 'shop' ? 'Shop order' : shows.get(String(o.showId))?.title}</span></span>
                </Link>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${o.status === 'paid' ? 'bg-[#DDF6EF] text-teal-ink' : o.status === 'canceled' ? 'bg-ink/5 text-slate' : 'bg-[#FFE8EC] text-lose'}`}>
                  {o.status === 'paid' ? ({ unfulfilled: 'Paid · packing soon', packed: 'Packed', shipped: 'Shipped', delivered: 'Delivered' }[o.fulfilment ?? 'unfulfilled']) : o.status === 'canceled' ? 'Released' : 'Payment failed'}</span>
              </div>
              <ul className="mt-2 text-sm">{o.lines.map((l) => <li key={String(l.itemId)} className="flex justify-between py-0.5"><span>{l.name}</span><span className="num">{usd(l.cents)}</span></li>)}</ul>
              <div className="mt-2 flex justify-between border-t border-ink/10 pt-2 text-sm"><span className="text-slate">Shipping · one box</span><span className="num">{usd(o.shippingCents, { cents: true })}</span></div>
              <div className="flex justify-between font-bold"><span>Total</span><span className="num">{usd(o.totalCents, { cents: true })}</span></div>
            </div>
          ))}
        </section>
        <SiteFooter />
      </div>
    </div>
  );
}
