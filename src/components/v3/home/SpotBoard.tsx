'use client';
import Link from 'next/link';
import { useLive } from '../live/LiveContext';
import { EYEBROW, H2, GOLD_BTN } from '../ui';

const HUES = [['#5B45F0', '#3420C4'], ['#0A7D70', '#065A51'], ['#C93A30', '#8E1F18'], ['#2F6FE0', '#1A4FA0'], ['#B8329A', '#7E1A68'], ['#C2570F', '#8A3F0C'], ['#1B7F45', '#0F5E33'], ['#4F46E5', '#2A2290'], ['#D1335B', '#8E1530'], ['#0E7490', '#0A4F63']];
const tile: React.CSSProperties = { height: 52, borderRadius: 10, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1, transition: 'background .4s, color .4s' };
import { usd0 } from '../ui';
const code = (name: string, key: string) => (key.length <= 4 ? key.toUpperCase() : name.split(/\s+/).map((w) => w[0]).join('').slice(0, 3).toUpperCase());

export type BoardSpot = { key: string; name: string; state: 'sold' | 'now' | 'open'; cents: number | null };

/** The colourful spot board: sold spots light up, the one on the block shimmers. Updates live. */
export function SpotBoard({ spots, href, title, text, cta, label }: { spots: BoardSpot[]; href: string; title: string; text: string; cta: string; label: string }) {
  const live = useLive();
  const view = spots.map((s) => {
    if (live.live) {
      if (live.item?.spotKey === s.key && live.item.status === 'live') return { ...s, state: 'now' as const, cents: live.item.currentCents };
      if (s.key in live.sold) return { ...s, state: 'sold' as const, cents: live.sold[s.key] };
    }
    return s;
  });
  const soldN = view.filter((s) => s.state === 'sold').length;
  return (
    <div className="glass edge boardGrid" style={{ borderRadius: 20, padding: 26, display: 'grid', gridTemplateColumns: '330px 1fr', gap: 30, alignItems: 'center' }}>
      <div aria-hidden="true" style={{ position: 'absolute', inset: 0, borderRadius: 'inherit', overflow: 'hidden', pointerEvents: 'none' }}>
        <div className="aur" style={{ position: 'absolute', right: -80, top: -140, width: 440, height: 440, borderRadius: '50%', background: 'radial-gradient(circle, var(--glow1), transparent 62%)' }} />
        <div className="aur" style={{ position: 'absolute', left: '32%', bottom: -200, width: 460, height: 460, borderRadius: '50%', background: 'radial-gradient(circle, var(--glow2), transparent 62%)', animationDelay: '-9s' }} />
        <div className="aur" style={{ position: 'absolute', left: -160, top: -60, width: 380, height: 380, borderRadius: '50%', background: 'radial-gradient(circle, var(--glow3), transparent 62%)', animationDelay: '-15s' }} />
      </div>
      <div style={{ position: 'relative' }}>
        <div style={EYEBROW}>{label}</div>
        <h2 style={H2}>{title}</h2>
        <p className="desc" style={{ margin: '10px 0 0', color: 'var(--muted)' }}>{text}</p>
        <div style={{ marginTop: 14, display: 'flex', gap: 14, fontSize: 12, color: 'var(--muted)', flexWrap: 'wrap' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 12, height: 12, borderRadius: 3, background: 'linear-gradient(135deg,#5B45F0,#D1335B 50%,#0A7D70)' }} />Sold</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span className="block" style={{ width: 12, height: 12, borderRadius: 3, animation: 'holoB 2.4s ease-in-out infinite alternate' }} />On the block</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 12, height: 12, borderRadius: 3, background: 'var(--tile)' }} />Open</span>
        </div>
        <div style={{ marginTop: 18, display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <span className="bc goldtext" style={{ fontSize: 44, lineHeight: 1 }}>{soldN}</span>
          <span style={{ color: 'var(--muted)' }}>of {view.length} spots sold</span>
        </div>
        <div className="bar" style={{ marginTop: 10 }}><span style={{ width: `${view.length ? Math.round((soldN / view.length) * 100) : 0}%` }} /></div>
        <Link href={href} className="btn gold" style={{ ...GOLD_BTN, marginTop: 18 }}>{cta}</Link>
      </div>
      <div className="spotGrid" aria-label="Team spots" style={{ position: 'relative', display: 'grid', gridTemplateColumns: 'repeat(6,1fr)', gap: 8 }}>
        {view.map((s, i) => {
          const h = HUES[(i * 3) % HUES.length];
          const st: React.CSSProperties = s.state === 'sold'
            ? { ...tile, color: '#fff', textShadow: '0 1px 1px rgba(0,0,0,.2)', background: `linear-gradient(160deg,rgba(255,255,255,.2),rgba(255,255,255,0) 45%), linear-gradient(135deg,${h[0]},${h[1]})`, boxShadow: `0 10px 20px -12px ${h[0]}, inset 0 1px 0 rgba(255,255,255,.25)` }
            : s.state === 'now' ? { ...tile, color: 'var(--ink)' }
              : { ...tile, background: 'var(--tile)', color: 'var(--tile-ink)', boxShadow: `inset 0 -3px 0 ${h[0]}99` };
          return (
            <div key={s.key + s.state} className={s.state === 'sold' ? 'sold' : s.state === 'now' ? 'block' : ''} style={st} title={s.name}>
              <span className="bc" style={{ fontSize: 15, letterSpacing: '.04em' }}>{code(s.name, s.key)}</span>
              <span style={{ fontSize: 10.5, fontWeight: 600, opacity: .9 }}>{s.state === 'sold' ? usd0(s.cents) : s.state === 'now' ? 'on the block' : 'open'}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
