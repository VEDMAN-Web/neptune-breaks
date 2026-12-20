import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { Blobs } from '@/components/Blobs';
import { ReportProblem } from '@/components/account/ReportProblem';
import { ReceivedButton } from '@/components/account/Actions';
import { currentUser } from '@/lib/auth';
import { cols } from '@/lib/db';
import { usd } from '@/lib/money';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Order' };

const STEPS = ['Paid', 'Packed', 'Shipped', 'Delivered'] as const;

export default async function OrderPage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const u = await currentUser();
  if (!u) redirect(`/join?mode=signin&next=/orders/${number}`);
  const c = await cols();
  const o = await c.orders.findOne({ number, buyerId: u._id });
  if (!o) notFound();
  const [seller, show, listings, kase] = await Promise.all([
    c.sellers.findOne({ _id: o.sellerId }),
    o.kind === 'show' ? c.shows.findOne({ _id: o.showId }) : Promise.resolve(null),
    c.listings.find({ _id: { $in: o.lines.map((l) => l.itemId) } }).toArray(),
    c.cases.findOne({ orderId: o._id }, { sort: { createdAt: -1 } }),
  ]);
  const pic = new Map(listings.map((l) => [String(l._id), l.photos?.[0]]));
  const f = o.fulfilment ?? 'unfulfilled';
  const reached = o.status !== 'paid' ? 0 : f === 'delivered' ? 4 : f === 'shipped' ? 3 : f === 'packed' ? 2 : 1;

  return (
    <div className="relative min-h-screen overflow-hidden">
      <Blobs />
      <div className="relative mx-auto flex max-w-[860px] flex-col gap-5 px-4 pt-4 sm:px-8">
        <SiteHeader />
        <div>
          <Link href="/wins" className="text-sm font-semibold text-violet">← Your wins &amp; orders</Link>
          <h1 className="num mt-1 text-4xl font-bold tracking-tight">{o.number}</h1>
          <p className="text-slate">{o.kind === 'shop' ? 'Shop order' : `Show: ${show?.title ?? ''}`} · from {seller?.name} · {o.createdAt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</p>
        </div>

        <ol aria-label="Order progress" className="glass grid grid-cols-4 gap-2 rounded-[22px] p-5">
          {STEPS.map((step, i) => (
            <li key={step} className={`flex flex-col gap-2 text-sm font-semibold ${i < reached ? 'text-ink' : 'text-slate'}`}>
              <span className={`h-1.5 rounded-full ${i < reached ? 'bg-teal' : 'bg-ink/10'}`} />{step}
            </li>
          ))}
        </ol>
        {o.tracking && (
          <div className="glass flex flex-wrap items-center justify-between gap-3 rounded-[18px] p-4 text-sm">
            <span><b>{o.tracking.carrier}</b> tracking <span className="num font-semibold">{o.tracking.number}</span></span>
            {f === 'shipped' && <ReceivedButton number={o.number} />}
          </div>
        )}
        {o.shipsWith && <p className="rounded-[18px] bg-[#DDF6EF] p-4 text-sm font-semibold text-teal-ink">This ships in the same box as your show wins, so shipping was free.</p>}

        <section className="glass rounded-[22px] p-5">
          <ul className="divide-y divide-ink/5">
            {o.lines.map((l) => (
              <li key={String(l.itemId)} className="flex items-center gap-4 py-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={pic.get(String(l.itemId)) ?? show?.cover ?? '/img/site/box-aurora.webp'} alt="" className="h-20 w-16 shrink-0 rounded-lg object-contain" loading="lazy" />
                <span className="flex-1 font-semibold">{l.name}</span><span className="num font-bold">{usd(l.cents)}</span>
              </li>
            ))}
          </ul>
          <div className="flex justify-between border-t border-ink/10 pt-3 text-sm"><span className="text-slate">Shipping</span><span className="num">{o.shippingCents ? usd(o.shippingCents, { cents: true }) : 'Free'}</span></div>
          <div className="flex justify-between text-lg font-bold"><span>Total</span><span className="num">{usd(o.totalCents, { cents: true })}</span></div>
          <p className="mt-1 text-sm text-slate">{o.status === 'paid' ? 'Paid' : o.status === 'canceled' ? 'Released' : 'Payment failed'}</p>
        </section>

        <section className="glass flex flex-col gap-3 rounded-[22px] p-5">
          <h2 className="text-lg font-bold">Need help?</h2>
          {kase ? (
            <div className="flex flex-col gap-2 text-sm">
              <p><b>Request {kase.status === 'open' ? 'sent' : kase.status === 'seller_replied' ? 'answered by the seller' : kase.status}.</b> {kase.status === 'open' && `The seller has until ${kase.replyBy.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} to reply.`}</p>
              {kase.messages.map((m, i) => <p key={i} className="rounded-xl bg-white/70 p-3"><b className="capitalize">{m.from}:</b> {m.text}</p>)}
            </div>
          ) : o.status === 'paid' ? <ReportProblem number={o.number} /> : <p className="text-sm text-slate">Help opens once the order is paid.</p>}
        </section>
        <SiteFooter />
      </div>
    </div>
  );
}
