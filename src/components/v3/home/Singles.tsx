'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Carousel } from '../Carousel';
import { EYEBROW, H2 } from '../ui';

export type SingleCard = { id: string; slug: string; title: string; sport: string; grade: string; price: string; img: string | null; art: string };
const ARTS = ['linear-gradient(150deg,#FFE3A8,#E8C766 40%,#C4862F 75%,#FFF1C2)', 'linear-gradient(150deg,#DDE5FF,#8E9CF5 35%,#F4CBFF 60%,#A9F3E8)', 'linear-gradient(150deg,#BFF7E9,#34D8C8 40%,#1E7F8A 80%,#C9FFF4)'];

/** "Fresh singles": sport chips filter a sliding row of cards with quick add-to-cart and save. */
export function Singles({ cards, sports, eyebrow, title, linkLabel, total }: { cards: SingleCard[]; sports: string[]; eyebrow: string; title: string; linkLabel: string; total: number }) {
  const [sport, setSport] = useState(sports[0] ?? 'All');
  const [msg, setMsg] = useState('');
  const router = useRouter();
  const shown = cards.filter((c) => sport === 'All' || c.sport === sport);

  async function act(e: React.MouseEvent, url: string, init: RequestInit, done: string) {
    e.preventDefault(); e.stopPropagation();
    const r = await fetch(url, init);
    if (r.status === 401) return router.push(`/join?next=${encodeURIComponent('/')}`);
    const j = await r.json().catch(() => ({}));
    setMsg(j.ok ? done : j.message ?? 'Try again');
    if (j.ok) router.refresh();
    setTimeout(() => setMsg(''), 2500);
  }

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div><div style={EYEBROW}>{eyebrow}</div><h2 style={H2}>{title}</h2></div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="chipRow" style={{ display: 'flex', gap: 6, marginRight: 8 }} role="group" aria-label="Filter by sport">
            {sports.map((l) => <button key={l} type="button" className={`chip${sport === l ? ' on' : ''}`} aria-pressed={sport === l} onClick={() => setSport(l)}>{l}</button>)}
          </div>
        </div>
      </div>
      <div style={{ marginTop: 18 }}>
        <Carousel label="Singles" inline padding="8px 4px 14px" resetKey={sport}
          footer={<Link href="/shop" className="lnk" style={{ marginTop: 16, fontSize: 13 }}>{linkLabel.replace('{n}', String(total))} →</Link>}>
          {(shown.length ? shown : cards).map((c, i) => (
            <article key={c.id} className="glass card" style={{ flex: '0 0 181px', borderRadius: 14, padding: 9, display: 'flex', flexDirection: 'column', gap: 8 }}>
              <span className="tilt" style={{ position: 'relative', display: 'block', borderRadius: 9, padding: 4, background: ARTS[i % 3] }}>
                <Link href={`/card/${c.slug}`} tabIndex={-1} aria-hidden="true" style={{ display: 'block' }}>
                {c.img
                  ? <Image src={c.img} alt={c.title} width={165} height={231} sizes="165px" loading="lazy" style={{ display: 'block', width: '100%', height: 'auto', aspectRatio: '5/7', objectFit: 'cover', borderRadius: 6 }} />
                  : <span style={{ display: 'block', width: '100%', aspectRatio: '5/7', borderRadius: 6, background: c.art }} />}
                </Link>
                <span className="glare" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'linear-gradient(110deg,transparent 30%,rgba(255,255,255,.5) 48%,transparent 62%)' }} />
                <span className="quick" style={{ position: 'absolute', left: 8, right: 8, bottom: 8, display: 'flex', gap: 6 }}>
                  <button type="button" className="gold" onClick={(e) => act(e, '/api/cart', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ listingId: c.id }) }, 'Added to cart')} style={{ flex: 1, height: 30, borderRadius: 8, display: 'grid', placeItems: 'center', fontSize: 12, fontWeight: 700, color: '#0A1030', border: 0, cursor: 'pointer' }}>Add to cart</button>
                  <button type="button" aria-label="Save for later" onClick={(e) => act(e, `/api/watch/${c.id}`, { method: 'POST' }, 'Saved')} style={{ width: 30, height: 30, borderRadius: 8, display: 'grid', placeItems: 'center', background: 'rgba(6,10,24,.75)', color: '#fff', border: 0, cursor: 'pointer' }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z" /></svg>
                  </button>
                </span>
              </span>
              <Link href={`/card/${c.slug}`} style={{ fontSize: 12.5, fontWeight: 600, lineHeight: 1.3, minHeight: 32 }}>{c.title}</Link>
              <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="bc" style={{ background: 'var(--badge-bg)', color: 'var(--badge-ink)', border: '1px solid var(--line)', padding: '0 6px', borderRadius: 5, fontSize: 12 }}>{c.grade}</span>
                <span className="bc goldtext" style={{ fontSize: 20 }}>{c.price}</span>
              </span>
            </article>
          ))}
        </Carousel>
      </div>
      <div role="status" aria-live="polite" className="sr">{msg}</div>
      {msg && <div className="glass up" style={{ position: 'fixed', left: '50%', bottom: 24, transform: 'translateX(-50%)', zIndex: 60, padding: '10px 16px', borderRadius: 12, fontWeight: 600, fontSize: 13 }}>{msg}</div>}
    </>
  );
}
