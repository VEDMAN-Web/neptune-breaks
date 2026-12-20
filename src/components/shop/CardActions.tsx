'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

async function call(url: string, method = 'POST', data?: unknown) {
  const r = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: data ? JSON.stringify(data) : undefined });
  return { status: r.status, json: await r.json().catch(() => ({ ok: false, message: 'Try again' })) };
}

export function CardActions({ listingId, inCart: initialCart, watching: initialWatch, available, own, returnTo }: {
  listingId: string; inCart: boolean; watching: boolean; available: boolean; own: boolean; returnTo: string;
}) {
  const [inCart, setInCart] = useState(initialCart);
  const [watching, setWatching] = useState(initialWatch);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const router = useRouter();
  const join = () => router.push(`/join?next=${encodeURIComponent(returnTo)}`);

  async function add(thenCart: boolean) {
    if (inCart) { if (thenCart) router.push('/cart'); return; }
    setBusy(true); setMsg('');
    const r = await call('/api/cart', 'POST', { listingId });
    setBusy(false);
    if (r.status === 401) return join();
    if (!r.json.ok) return setMsg(r.json.message);
    setInCart(true); router.refresh();
    if (thenCart) router.push('/cart'); else setMsg('Added to your cart');
  }
  async function toggleWatch() {
    const r = await call(`/api/watch/${listingId}`);
    if (r.status === 401) return join();
    if (r.json.ok) setWatching(r.json.watching);
  }

  if (own) return <p className="rounded-2xl bg-white/70 p-4 text-sm font-semibold text-slate">This is your listing.</p>;
  return (
    <div className="flex flex-col gap-2.5">
      {available ? (
        <>
          <button className="btn gold h-14 text-lg font-bold" disabled={busy} onClick={() => void add(true)}>Buy now</button>
          <button className="btn btn-ghost h-12" disabled={busy} onClick={() => void add(false)}>{inCart ? 'In your cart ✓' : 'Add to cart'}</button>
        </>
      ) : <p className="rounded-2xl bg-white/70 p-4 text-center font-semibold">This card has sold.</p>}
      <button className="btn h-11 text-sm text-violet" aria-pressed={watching} onClick={() => void toggleWatch()}>{watching ? '★ On your watchlist' : '☆ Watch this card'}</button>
      {msg && <p role="status" className="pop text-center text-sm font-semibold text-teal-ink">{msg}</p>}
    </div>
  );
}
