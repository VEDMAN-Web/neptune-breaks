'use client';
import { scrolling } from '../scrolling';
import { useEffect, useRef, useState } from 'react';

/** Runs `tick` once a second, only while the element is on screen and the tab is visible. */
function useVisibleTick(ref: React.RefObject<HTMLElement | null>) {
  const [s, setS] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setS(99); return; }
    let on = false;
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; }, { threshold: 0.2 });
    if (ref.current) io.observe(ref.current);
    const t = setInterval(() => { if (on && !document.hidden && !scrolling()) setS((x) => x + 1); }, 1000);
    return () => { io.disconnect(); clearInterval(t); };
  }, [ref]);
  return s;
}

const HEX = '0123456789abcdef';

/** The lock code "types in" from scrambled characters, then holds, then repeats. */
export function HashType({ code }: { code: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const s = useVisibleTick(ref);
  const ph = s >= 99 ? 9 : s % 10;
  const text = code.split('').map((ch, i) => (ph >= 4 || i < ph * 8 ? ch : HEX[(i * 7 + s * 3) % 16])).join('');
  return <div ref={ref} className="shine" style={{ font: '500 12px ui-monospace, monospace', color: 'var(--teal)', background: 'var(--soft)', border: '1px solid rgba(var(--teal-rgb),.3)', borderRadius: 10, padding: '10px 12px', wordBreak: 'break-all' }} aria-label={`Lock code ${code}`}>{text}</div>;
}

/** Receipt lines appear one by one, ending on the single charge. */
export function Receipt({ lines }: { lines: { label: string; value: string }[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const s = useVisibleTick(ref);
  const n = s >= 99 ? lines.length : 1 + Math.min(lines.length - 1, s % (lines.length + 2));
  return (
    <div ref={ref} style={{ background: 'var(--soft)', border: '1px solid var(--line)', borderRadius: 10, padding: '8px 12px', display: 'flex', flexDirection: 'column', gap: 4, minHeight: 108 }}>
      {lines.slice(0, n).map((r, i) => (
        <div key={i} className="slideIn" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, ...(i === lines.length - 1 ? { borderTop: '1px dashed var(--line)', paddingTop: 4, color: 'var(--teal)' } : {}) }}>
          <span>{r.label}</span><b>{r.value}</b>
        </div>
      ))}
    </div>
  );
}
