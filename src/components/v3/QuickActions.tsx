'use client';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';

/** "Add to cart" and "Save" buttons that slide up over a card picture on hover. */
export function QuickActions({ id }: { id: string }) {
  const router = useRouter();
  const [msg, setMsg] = useState('');
  async function act(url: string, init: RequestInit, done: string) {
    const r = await fetch(url, init);
    if (r.status === 401) return router.push(`/join?next=${encodeURIComponent(location.pathname + location.search)}`);
    const j = await r.json().catch(() => ({}));
    setMsg(j.ok ? done : j.message ?? 'Try again');
    if (j.ok) router.refresh();
    setTimeout(() => setMsg(''), 2500);
  }
  return (
    <>
      <span className="quick" style={{ position: 'absolute', left: 8, right: 8, bottom: 8, display: 'flex', gap: 6 }}>
        <button type="button" className="gold" onClick={() => act('/api/cart', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ listingId: id }) }, 'Added to cart')} style={{ flex: 1, height: 30, borderRadius: 8, display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 700, color: '#0A1030', border: 0, cursor: 'pointer' }}>Add to cart</button>
        <button type="button" aria-label="Save for later" onClick={() => act(`/api/watch/${id}`, { method: 'POST' }, 'Saved')} style={{ width: 30, height: 30, borderRadius: 8, display: 'grid', placeItems: 'center', background: 'rgba(6,10,24,.75)', color: '#fff', border: 0, cursor: 'pointer' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z" /></svg>
        </button>
      </span>
      {msg && typeof document !== 'undefined' && createPortal(<span role="status" className="glass up toast" style={{ position: 'fixed', left: '50%', bottom: 24, transform: 'translateX(-50%)', zIndex: 60, padding: '10px 16px', borderRadius: 12, fontWeight: 600, fontSize: 13 }}>{msg}</span>, document.body.querySelector('.nb') ?? document.body)}
    </>
  );
}
