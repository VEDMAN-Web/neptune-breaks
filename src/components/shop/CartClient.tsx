'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { usd } from '@/lib/money';
import { JoinFlow } from '@/components/JoinFlow';
import type { CartGroup } from '@/server/shop';

export function CartClient({ groups, totalCents, card, ready }: { groups: CartGroup[]; totalCents: number; card: string | null; ready: { profileDone: boolean; hasCard: boolean } }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [needSetup, setNeedSetup] = useState(false);
  const [done, setDone] = useState<string[] | null>(null);
  const router = useRouter();

  async function remove(listingId: string) {
    await fetch('/api/cart', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ listingId }) });
    router.refresh();
  }
  async function pay() {
    setBusy(true); setErr('');
    const r = await fetch('/api/checkout', { method: 'POST' }).then((x) => x.json());
    setBusy(false);
    if (r.code === 'card' || r.code === 'profile') return setNeedSetup(true);
    if (!r.ok) { setErr(r.message); router.refresh(); return; }
    setDone(r.orders);
    router.refresh();
  }

  if (done) return (
    <div className="glass pop flex flex-col items-center gap-3 rounded-[28px] p-10 text-center">
      <span className="grid h-16 w-16 place-items-center rounded-full bg-teal-soft text-2xl text-teal-ink">✓</span>
      <h2 className="text-2xl font-bold">Paid. Thank you!</h2>
      <p className="text-slate">Order {done.join(', ')}. We’ll tell you when it ships.</p>
      <div className="flex gap-2"><Link href={`/orders/${done[0]}`} className="btn btn-dark">Track order</Link><Link href="/shop" className="btn btn-ghost">Keep shopping</Link></div>
    </div>
  );
  if (!groups.length) return (
    <div className="glass flex flex-col items-center gap-3 rounded-[28px] p-10 text-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/img/site/box-halo.webp" alt="" className="w-40" />
      <h2 className="text-2xl font-bold">Your cart is empty</h2>
      <Link href="/shop" className="btn gold px-6 font-bold">Shop cards</Link>
    </div>
  );
  return (
    <div className="flex flex-wrap items-start gap-6">
      <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-4">
        {groups.map((g) => (
          <section key={g.sellerId} className="glass rounded-[24px] p-5">
            <div className="mb-2 flex justify-between gap-2 text-sm"><b>From {g.sellerName}</b><span className={g.shippingCents === 0 ? 'font-semibold text-teal-ink' : 'text-slate'}>{g.shipNote}</span></div>
            <ul className="divide-y divide-ink/5">
              {g.lines.map((l) => (
                <li key={l.listingId} className="flex items-center gap-4 py-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {l.photo ? <img src={l.photo} alt="" className="h-24 w-[68px] shrink-0 object-contain" loading="lazy" /> : <span className="h-24 w-[68px] shrink-0 rounded-lg" style={{ background: l.art }} />}
                  <div className="min-w-0 flex-1">
                    <Link href={`/card/${l.slug}`} className="font-semibold">{l.title}</Link>
                    <div className="text-sm text-slate">{l.grade}{!l.available && <b className="ml-2 text-lose">Sold to someone else</b>}</div>
                    <button className="mt-1 text-sm font-semibold text-lose" onClick={() => void remove(l.listingId)}>Remove</button>
                  </div>
                  <span className={`num text-lg font-bold ${l.available ? '' : 'text-slate line-through'}`}>{usd(l.priceCents)}</span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <aside className="glass sticky top-4 flex w-full flex-[1_1_300px] flex-col gap-3 rounded-[24px] p-5">
        <h2 className="text-lg font-bold">Summary</h2>
        {groups.map((g) => (
          <div key={g.sellerId} className="text-sm">
            <div className="flex justify-between"><span>{g.sellerName}</span><span className="num">{usd(g.itemsCents, { cents: true })}</span></div>
            <div className="flex justify-between text-slate"><span>Shipping</span><span className={`num ${g.shippingCents === 0 ? 'font-semibold text-teal-ink' : ''}`}>{g.shippingCents === 0 ? 'Free' : usd(g.shippingCents, { cents: true })}</span></div>
          </div>
        ))}
        <div className="flex justify-between border-t border-ink/10 pt-3 text-lg font-bold"><span>Total</span><span className="num">{usd(totalCents, { cents: true })}</span></div>
        {needSetup ? <JoinFlow start={{ signedIn: true, profileDone: ready.profileDone, hasCard: false }} needCard returnTo="/cart" onDone={() => { setNeedSetup(false); void pay(); }} />
          : <button className="btn gold h-14 text-lg font-bold" disabled={busy || totalCents === 0} onClick={() => void pay()}>{busy ? 'Paying…' : `Pay ${usd(totalCents, { cents: true })}`}</button>}
        <p className="text-xs text-slate">{card ? `With ${card}. ` : ''}Sales tax is added once tax collection is set up.</p>
        {err && <p role="alert" className="rounded-xl bg-lose-soft px-3 py-2 text-sm font-semibold text-lose">{err}</p>}
      </aside>
    </div>
  );
}
