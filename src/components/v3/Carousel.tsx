'use client';
import { Children, useCallback, useEffect, useRef, useState } from 'react';

const arrowStyle: React.CSSProperties = { position: 'absolute', zIndex: 3, top: 'calc(50% - 24px)', width: 44, height: 44, backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', boxShadow: 'var(--glass-shadow)' };
const mask = 'linear-gradient(90deg,transparent,#000 28px,#000 calc(100% - 28px),transparent)';

/**
 * Sliding row from the design: arrows on each side, auto-advance every few seconds, pips and a progress bar.
 * Auto-advance stops while hovered or focused, while off screen, while the tab is hidden, and for reduced motion.
 * Swipe works on touch screens. Items are rendered on the server and passed as children.
 */
export function Carousel({ children, label, gap = 14, every = 4000, padding = '8px 4px 12px', footer, inline = false, resetKey }: {
  children: React.ReactNode; label: string; gap?: number; every?: number; padding?: string; footer?: React.ReactNode;
  /** Arrows sit beside the row instead of overlapping its edges. */ inline?: boolean; resetKey?: string;
}) {
  const items = Children.toArray(children);
  const view = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [i, setI] = useState(0);
  const [max, setMax] = useState(0);
  const [step, setStep] = useState(0);
  const hold = useRef(false);
  const seen = useRef(false);

  const measure = useCallback(() => {
    const first = track.current?.firstElementChild as HTMLElement | null;
    const w = view.current?.clientWidth ?? 0;
    if (!first || !w) return;
    const s = first.offsetWidth + gap;
    const vis = Math.max(1, Math.floor((w - 8 + gap) / s));
    setStep(s);
    setMax(Math.max(0, items.length - vis));
  }, [gap, items.length]);

  useEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (view.current) ro.observe(view.current);
    const io = new IntersectionObserver(([e]) => { seen.current = e.isIntersecting; }, { threshold: 0.2 });
    if (view.current) io.observe(view.current);
    return () => { ro.disconnect(); io.disconnect(); };
  }, [measure]);

  useEffect(() => { setI((x) => Math.min(x, max)); }, [max]);
  useEffect(() => { setI(0); measure(); }, [resetKey, measure]);

  useEffect(() => {
    if (!max || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => { if (!hold.current && seen.current && !document.hidden) setI((x) => (x >= max ? 0 : x + 1)); }, every);
    return () => clearInterval(t);
  }, [max, every]);

  const go = (d: number) => setI((x) => (x + d > max ? 0 : x + d < 0 ? max : x + d));
  const touch = useRef<number | null>(null);

  return (
    <>
      <div style={inline ? { position: 'relative', display: 'flex', alignItems: 'center', gap: 12 } : { position: 'relative' }}
        onMouseEnter={() => { hold.current = true; }} onMouseLeave={() => { hold.current = false; }}
        onFocusCapture={() => { hold.current = true; }} onBlurCapture={() => { hold.current = false; }}
        onTouchStart={(e) => { touch.current = e.touches[0].clientX; hold.current = true; }}
        onTouchEnd={(e) => { const s = touch.current; touch.current = null; if (s != null) { const dx = e.changedTouches[0].clientX - s; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); } }}
        role="region" aria-roledescription="carousel" aria-label={label}>
        <button type="button" className="arrow carArrow" onClick={() => go(-1)} aria-label={`Previous ${label.toLowerCase()}`} style={inline ? { ...arrowStyle, position: 'relative', top: undefined, flex: 'none' } : { ...arrowStyle, left: -16 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
        </button>
        <div ref={view} style={inline ? { flex: 1, minWidth: 0, overflow: 'hidden', padding, WebkitMaskImage: mask, maskImage: mask } : { overflow: 'hidden', padding, marginLeft: -4, marginRight: -4, WebkitMaskImage: mask, maskImage: mask }}>
          <div ref={track} className="track" style={{ gap, transform: `translateX(-${i * step}px)` }}>{items}</div>
        </div>
        <button type="button" className="arrow carArrow" onClick={() => go(1)} aria-label={`Next ${label.toLowerCase()}`} style={inline ? { ...arrowStyle, position: 'relative', top: undefined, flex: 'none' } : { ...arrowStyle, right: -16 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6" /></svg>
        </button>
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14 }}>
        <div style={{ marginTop: 16, display: 'flex', alignItems: 'center', gap: 14, flex: 1 }}>
          <div style={{ display: 'flex', gap: 6 }}>
            {Array.from({ length: max + 1 }, (_, k) => (
              <button key={k} type="button" className={`pip${k === i ? ' on' : ''}`} onClick={() => { hold.current = true; setI(k); }} aria-label={`Go to slide ${k + 1}`} aria-current={k === i ? 'true' : undefined} />
            ))}
          </div>
          <div className="bar" style={{ flex: 1, maxWidth: 220 }}><span style={{ width: `${max ? Math.round((i / max) * 100) : 100}%` }} /></div>
        </div>
        {footer}
      </div>
    </>
  );
}
