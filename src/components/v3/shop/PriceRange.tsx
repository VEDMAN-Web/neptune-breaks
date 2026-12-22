'use client';
import { useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';

/** Two-handle price slider from the design. The shop list updates when a handle is let go. */
export function PriceRange({ lo, hi, min, max }: { lo: number; hi: number; min: number; max: number }) {
  const [a, setA] = useState(Math.max(lo, Math.min(min, hi)));
  const [b, setB] = useState(Math.min(hi, Math.max(max, lo)));
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const pct = (v: number) => ((v - lo) / Math.max(1, hi - lo)) * 100;
  const commit = (x: number, y: number) => {
    const q = new URLSearchParams(sp.toString());
    q.delete('page');
    if (x > lo) q.set('min', String(x)); else q.delete('min');
    if (y < hi) q.set('max', String(y)); else q.delete('max');
    router.push(`${path}${q.toString() ? `?${q}` : ''}`, { scroll: false });
  };
  const step = hi - lo > 500 ? 10 : 1;
  const thumb: React.CSSProperties = { position: 'absolute', top: 4, width: 17, height: 17, borderRadius: '50%', background: '#fff', pointerEvents: 'none' };
  return (
    <div>
      <div className="range2" style={{ position: 'relative', height: 24, marginTop: 4 }}>
        <div style={{ position: 'absolute', left: 0, right: 0, top: 11, height: 3, borderRadius: 3, background: 'var(--soft2)' }} />
        <div style={{ position: 'absolute', left: `${pct(a)}%`, right: `${100 - pct(b)}%`, top: 11, height: 3, borderRadius: 3, background: 'linear-gradient(90deg,var(--teal),#E8C766)' }} />
        <span style={{ ...thumb, left: `${pct(a)}%`, marginLeft: -8, border: '3px solid var(--teal)' }} />
        <span style={{ ...thumb, left: `${pct(b)}%`, marginLeft: -8, border: '3px solid #E8C766' }} />
        <input type="range" aria-label="Lowest price" min={lo} max={hi} step={step} value={a} onChange={(e) => setA(Math.min(Number(e.target.value), b - step))} onPointerUp={() => commit(a, b)} onKeyUp={() => commit(a, b)} />
        <input type="range" aria-label="Highest price" min={lo} max={hi} step={step} value={b} onChange={(e) => setB(Math.max(Number(e.target.value), a + step))} onPointerUp={() => commit(a, b)} onKeyUp={() => commit(a, b)} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--muted)' }}><span>${a.toLocaleString('en-US')}</span><span>${b.toLocaleString('en-US')}</span></div>
    </div>
  );
}
