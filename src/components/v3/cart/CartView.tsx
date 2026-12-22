'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { usd } from '@/lib/money';
import type { CartGroup } from '@/server/shop';
import { Icon } from '../Icon';

export type Rec = { id: string; slug: string; title: string; price: string; img: string | null; art: string };
const STEPS = ['Cart', 'Pay', 'Ships'];

function Steps({ at }: { at: number }) {
  return (
    <ol style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', gap: 8, alignItems: 'center', fontSize: 12.5 }}>
      {STEPS.map((l, i) => (
        <li key={l} style={{ display: 'flex', alignItems: 'center', gap: 8 }} aria-current={i === at ? 'step' : undefined}>
          {i > 0 && <span aria-hidden="true" style={{ width: 28, height: 1, background: 'var(--line)' }} />}
          <span style={{ width: 22, height: 22, borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: 11, fontWeight: 700, ...(i < at ? { background: 'var(--teal)', color: 'var(--bg)' } : i === at ? { background: '#E8C766', color: '#0A1030' } : { background: 'var(--soft2)', color: 'var(--muted)' }) }}>{i < at ? '✓' : i + 1}</span>
          <span style={{ fontWeight: i === at ? 700 : 500, color: i === at ? 'var(--ink)' : 'var(--muted)' }}>{l}</span>
        </li>
      ))}
    </ol>
  );
}

/** The cart from the design: one card per seller, show-box note, add-ons, order summary and Stripe pay. */
export function CartView({ groups, totalCents, count, card, recs, liveWins }: { groups: CartGroup[]; totalCents: number; count: number; card: string | null; recs: Rec[]; liveWins: string | null }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [done, setDone] = useState<string[] | null>(null);
  // The thank-you message replaces the cart at the top of the page, so go there.
  useEffect(() => { if (done) window.scrollTo(0, 0); }, [done]);
  const router = useRouter();
  const itemsCents = groups.reduce((a, g) => a + g.itemsCents, 0);
  const shipCents = groups.reduce((a, g) => a + g.shippingCents, 0);
  const allFree = groups.length > 0 && shipCents === 0;

  async function remove(listingId: string) {
    await fetch('/api/cart', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ listingId }) });
    router.refresh();
  }
  async function add(listingId: string) {
    const r = await fetch('/api/cart', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ listingId }) }).then((x) => x.json()).catch(() => ({}));
    if (!r.ok) setErr(r.message ?? 'Try again');
    router.refresh();
  }
  async function pay() {
    setBusy(true); setErr('');
    const r = await fetch('/api/checkout', { method: 'POST' }).then((x) => x.json()).catch(() => ({ ok: false, message: 'Try again' }));
    setBusy(false);
    if (r.code === 'card' || r.code === 'profile') return router.push('/join?next=/cart&card=1');
    if (!r.ok) { setErr(r.message); router.refresh(); return; }
    setDone(r.orders); router.refresh();
  }

  const head = (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: '14px 24px' }}>
      <div><h1 className="bc" style={{ margin: 0, fontSize: 34, lineHeight: 1 }}>Cart</h1><div style={{ marginTop: 6, fontSize: 13, color: 'var(--muted)' }}>{done ? 'Paid' : `${count} card${count === 1 ? '' : 's'}${allFree ? ', shipping free' : ''}`}</div></div>
      <Steps at={done ? 2 : 0} />
    </div>
  );

  if (done) return (
    <>
      {head}
      <div className="glass edge pop" style={{ marginTop: 22, borderRadius: 18, padding: 40, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, textAlign: 'center' }}>
        <span style={{ width: 64, height: 64, borderRadius: '50%', display: 'grid', placeItems: 'center', background: 'rgba(var(--teal-rgb),.14)', color: 'var(--teal)' }}><Icon name="check" size={30} stroke={2.6} /></span>
        <h2 className="bc" style={{ margin: 0, fontSize: 28 }}>Paid. It is yours.</h2>
        <p style={{ margin: 0, color: 'var(--muted)' }}>Order {done.join(', ')}. We email you tracking the day it ships.</p>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link href={`/orders/${done[0]}`} className="btn gold" style={{ display: 'inline-flex', alignItems: 'center', height: 44, padding: '0 18px', borderRadius: 11, fontWeight: 700, color: '#0A1030' }}>Track order</Link>
          <Link href="/shop" className="btn" style={{ display: 'inline-flex', alignItems: 'center', height: 44, padding: '0 18px', borderRadius: 11, fontWeight: 600, border: '1px solid var(--line)', background: 'var(--glass-bg)', color: 'var(--ink)' }}>Keep shopping</Link>
        </div>
      </div>
    </>
  );

  return (
    <>
      {head}
      <div className="cartGrid" style={{ marginTop: 22, display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 360px', gap: 24, alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, minWidth: 0 }}>
          {groups.length === 0 && (
            <div className="glass edge pop" style={{ borderRadius: 18, padding: 26, textAlign: 'center', color: 'var(--muted)' }}>Nothing in the cart yet. <Link href="/shop" className="lnk">Find a card</Link></div>
          )}
          {groups.map((g) => (
            <div key={g.sellerId} className="glass edge" style={{ borderRadius: 18, padding: '0 20px 4px' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px 12px', minHeight: 64, padding: '14px 0' }}>
                <span className="gold" style={{ width: 32, height: 32, borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: 11, fontWeight: 700, color: '#0A1030', flex: 'none' }}>{g.sellerName.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase()}</span>
                <b style={{ flex: 1, minWidth: 140, fontSize: 14 }}>{g.sellerName}</b>
                <span style={{ fontSize: 12, fontWeight: 600, display: 'inline-flex', gap: 6, alignItems: 'center', height: 28, padding: '0 10px', borderRadius: 999, ...(g.shippingCents === 0 ? { color: 'var(--teal)', background: 'rgba(var(--teal-rgb),.1)' } : { color: 'var(--muted)', background: 'var(--soft)' }) }}>
                  <Icon name="box" size={14} />{g.shippingCents === 0 ? `Free, ${g.shipNote.replace(/^Free · /, '')}` : `${usd(g.shippingCents, { cents: true })} shipping, one box`}
                </span>
              </div>
              {g.lines.map((l) => (
                <div key={l.listingId} style={{ display: 'grid', gridTemplateColumns: '56px minmax(0, 1fr) auto', gap: 16, alignItems: 'center', padding: '14px 0', borderTop: '1px solid var(--line)', opacity: l.available ? 1 : 0.6 }}>
                  {l.photo ? <Image src={l.photo} alt="" width={56} height={78} sizes="56px" style={{ display: 'block', width: 56, height: 'auto', aspectRatio: '5/7', objectFit: 'cover', borderRadius: 6, boxShadow: 'var(--thumb-shadow)' }} /> : <span style={{ width: 56, aspectRatio: '5/7', borderRadius: 6, background: l.art }} />}
                  <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <Link href={`/card/${l.slug}`} style={{ fontSize: 14, lineHeight: 1.3, fontWeight: 700 }}>{l.title}</Link>
                    <span style={{ fontSize: 12, color: l.available ? 'var(--muted)' : 'var(--live)' }}>{l.grade}{l.available ? '' : ' · Sold to someone else'}</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                    <span className="bc goldtext" style={{ fontSize: 24, lineHeight: 1, textDecoration: l.available ? undefined : 'line-through' }}>{usd(l.priceCents, { cents: false })}</span>
                    <button type="button" onClick={() => void remove(l.listingId)} aria-label={`Remove ${l.title}`} className="lnk" style={{ background: 'none', border: 0, padding: '2px 0', cursor: 'pointer', fontSize: 12 }}>Remove</button>
                  </div>
                </div>
              ))}
            </div>
          ))}
          {liveWins && (
            <div className="glass" style={{ borderRadius: 18, padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 14 }}>
              <span style={{ width: 36, height: 36, borderRadius: 10, display: 'grid', placeItems: 'center', flex: 'none', color: 'var(--teal)', background: 'rgba(var(--teal-rgb),.1)' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z" /><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" /></svg>
              </span>
              <div style={{ flex: 1, minWidth: 0 }}><b>Your live wins are separate</b><div className="desc" style={{ fontSize: 12, color: 'var(--muted)' }}>{liveWins}</div></div>
              <Link href="/wins" className="lnk" style={{ fontSize: 12.5 }}>See wins</Link>
            </div>
          )}
          {recs.length > 0 && (
            <section aria-label="Add to the box" style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 6 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12 }}>
                <h2 className="bc" style={{ margin: 0, fontSize: 20, lineHeight: 1 }}>{allFree ? 'Add to the box, ships free' : 'Add to the same box'}</h2>
                <Link href="/shop" className="lnk" style={{ fontSize: 12.5 }}>Shop singles</Link>
              </div>
              <div className="recGrid" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
                {recs.map((c) => (
                  <div key={c.id} className="glass card" style={{ borderRadius: 14, padding: '10px 12px 10px 10px', display: 'flex', gap: 12, alignItems: 'center' }}>
                    {c.img ? <Image src={c.img} alt="" width={44} height={62} sizes="44px" style={{ display: 'block', width: 44, height: 'auto', aspectRatio: '5/7', objectFit: 'cover', borderRadius: 5, flex: 'none' }} /> : <span style={{ width: 44, aspectRatio: '5/7', borderRadius: 5, background: c.art, flex: 'none' }} />}
                    <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <Link href={`/card/${c.slug}`} style={{ fontSize: 13, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.title}</Link>
                      <span className="bc goldtext" style={{ fontSize: 18, lineHeight: 1.1 }}>{c.price}</span>
                    </div>
                    <button type="button" onClick={() => void add(c.id)} aria-label={`Add ${c.title}`} className="chip" style={{ height: 36, padding: '0 16px', flex: 'none' }}>Add</button>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
        <aside className="glass edge up d2" style={{ position: 'sticky', top: 82, borderRadius: 18, padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 className="bc" style={{ margin: '0 0 2px', fontSize: 20, lineHeight: 1 }}>Order summary</h2>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span style={{ color: 'var(--muted)' }}>Cards ({count})</span><b>{usd(itemsCents, { cents: true })}</b></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span style={{ color: 'var(--muted)' }}>Shipping</span><b style={{ color: shipCents === 0 && groups.length ? 'var(--teal)' : undefined }}>{!groups.length ? '—' : shipCents === 0 ? 'Free with show box' : usd(shipCents, { cents: true })}</b></div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}><span style={{ color: 'var(--muted)' }}>Tax</span><b>Calculated at payment</b></div>
          <div style={{ height: 1, background: 'var(--line)' }} />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}><b>Total</b><span className="bc goldtext" style={{ fontSize: 34 }}>{usd(totalCents, { cents: true })}</span></div>
          <button type="button" className="btn gold" disabled={busy || totalCents === 0} onClick={() => void pay()} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontWeight: 700, fontSize: 14, borderRadius: 11, padding: '0 16px', height: 48, cursor: 'pointer', border: 0, whiteSpace: 'nowrap', color: '#0A1030', opacity: totalCents === 0 ? 0.5 : 1 }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
            {busy ? 'Paying…' : 'Pay securely with Stripe'}
          </button>
          <span className="desc" style={{ fontSize: 11.5, color: 'var(--muted)', textAlign: 'center' }}>{card ? `Charged to your ${card}. ` : 'Apple Pay, Google Pay and cards. '}We never see your card number.</span>
          {err && <p role="alert" style={{ margin: 0, borderRadius: 10, padding: '8px 12px', fontSize: 13, fontWeight: 600, color: 'var(--live)', background: 'rgba(229,41,75,.08)' }}>{err}</p>}
        </aside>
      </div>
    </>
  );
}
