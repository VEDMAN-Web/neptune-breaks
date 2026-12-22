'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Icon } from '../Icon';

const btn: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontWeight: 700, fontSize: 14, borderRadius: 11, padding: '0 16px', height: 44, cursor: 'pointer', border: 0, whiteSpace: 'nowrap' };

/** Add to cart, Buy now and Watch, as drawn in the card design. */
export function BuyBox({ listingId, inCart: initialCart, watching: initialWatch, available, own, returnTo }: { listingId: string; inCart: boolean; watching: boolean; available: boolean; own: boolean; returnTo: string }) {
  const [inCart, setInCart] = useState(initialCart);
  const [watching, setWatching] = useState(initialWatch);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const router = useRouter();
  const join = () => router.push(`/join?next=${encodeURIComponent(returnTo)}`);
  async function add(thenCart: boolean) {
    if (inCart) { if (thenCart) router.push('/cart'); return; }
    setBusy(true); setMsg('');
    const r = await fetch('/api/cart', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ listingId }) });
    setBusy(false);
    if (r.status === 401) return join();
    const j = await r.json().catch(() => ({ ok: false, message: 'Try again' }));
    if (!j.ok) return setMsg(j.message);
    setInCart(true); router.refresh();
    if (thenCart) router.push('/cart'); else setMsg('Added to your cart');
  }
  async function watch() {
    const r = await fetch(`/api/watch/${listingId}`, { method: 'POST' });
    if (r.status === 401) return join();
    const j = await r.json().catch(() => ({}));
    if (j.ok) setWatching(j.watching);
  }
  if (own) return <div className="glass" style={{ borderRadius: 14, padding: '12px 14px', fontWeight: 600, color: 'var(--muted)' }}>This is your listing.</div>;
  return (
    <>
      {available ? (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <button type="button" className="btn gold" disabled={busy} onClick={() => void add(false)} style={{ ...btn, color: '#0A1030' }}><Icon name={inCart ? 'check' : 'cart'} />{inCart ? 'In your cart' : 'Add to cart'}</button>
          <button type="button" className="btn" disabled={busy} onClick={() => void add(true)} style={{ ...btn, fontWeight: 600, border: '1px solid var(--line)', color: 'var(--ink)', background: 'var(--glass-bg)' }}>Buy now</button>
        </div>
      ) : <div className="glass" style={{ borderRadius: 14, padding: 14, textAlign: 'center', fontWeight: 700 }}>This card has sold.</div>}
      <button type="button" onClick={() => void watch()} aria-pressed={watching} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, height: 38, borderRadius: 11, cursor: 'pointer', fontSize: 13, fontWeight: 600, transition: 'all .25s', ...(watching ? { background: 'rgba(var(--teal-rgb),.14)', border: '1px solid var(--teal)', color: 'var(--teal)' } : { background: 'transparent', border: '1px dashed var(--line)', color: 'var(--muted)' }) }}>
        <Icon name="heart" size={15} /><span>{watching ? 'Watching. We will tell you if the price drops' : 'Watch this card'}</span>
      </button>
      {msg && <p role="status" className="pop" style={{ margin: 0, textAlign: 'center', fontSize: 13, fontWeight: 600, color: 'var(--teal)' }}>{msg}</p>}
    </>
  );
}
