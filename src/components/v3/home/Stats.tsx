'use client';
import { scrolling } from '../scrolling';
import { useEffect, useRef, useState } from 'react';
import { useLive } from '../live/LiveContext';

/** Counts up from zero when it scrolls into view, and rolls again every so often while visible. */
function Num({ to, seed }: { to: number; seed: number }) {
  const [v, setV] = useState(to);
  const el = useRef<HTMLDivElement>(null);
  const target = useRef(to);
  target.current = to;
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0, timer = 0, visible = false;
    const run = (from: number) => {
      const t0 = performance.now(), end = target.current, dur = 900;
      const step = (t: number) => {
        const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
        setV(Math.round(from + (end - from) * e));
        if (p < 1) raf = requestAnimationFrame(step);
      };
      cancelAnimationFrame(raf); raf = requestAnimationFrame(step);
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !visible) { visible = true; run(0); }
      if (!e.isIntersecting) visible = false;
    }, { threshold: 0.4 });
    if (el.current) io.observe(el.current);
    // Small roll from a nearby number now and then, so the strip feels alive.
    timer = window.setInterval(() => { if (visible && !document.hidden && !scrolling()) run(Math.max(0, target.current - (target.current > 50 ? 30 : 9))); }, 12000 + seed * 1500);
    return () => { io.disconnect(); clearInterval(timer); cancelAnimationFrame(raf); };
  }, [seed]);
  useEffect(() => { setV(to); }, [to]);
  return <div ref={el} className="bc goldtext num" style={{ fontSize: 42, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{v.toLocaleString('en-US')}</div>;
}

export function Stats({ items }: { items: { value: string; label: string; liveLabel?: string; idle?: { value: string; label: string } }[] }) {
  const live = useLive();
  return (
    <div className="glass edge rvs statGrid" style={{ display: 'grid', gridTemplateColumns: `repeat(${items.length},1fr)`, borderRadius: 18, overflow: 'hidden' }}>
      {items.map((x, i) => {
        const isLiveStat = x.value === 'live';
        const shown = isLiveStat && !live.live && x.idle ? x.idle : x;
        const n = isLiveStat && live.live ? live.viewers : Number(String(shown.value).replace(/[^0-9.]/g, ''));
        return (
          <div key={i} style={{ padding: '20px 22px', borderLeft: i ? '1px solid var(--line)' : undefined, textAlign: 'center' }}>
            {Number.isFinite(n) && String(shown.value) !== '' ? <Num to={n} seed={i} /> : <div className="bc goldtext" style={{ fontSize: 42, lineHeight: 1 }}>{shown.value}</div>}
            <div style={{ marginTop: 4, fontSize: 12.5, color: 'var(--muted)' }}>{shown.label}</div>
          </div>
        );
      })}
    </div>
  );
}
