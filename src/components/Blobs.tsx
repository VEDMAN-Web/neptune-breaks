/** Soft moving colour and a few twinkling stars behind a page. Colours follow the theme. */
export function Blobs() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="blob" style={{ width: 620, height: 620, left: -160, top: -200, background: 'var(--nb-glow1)' }} />
      <div className="blob" style={{ width: 560, height: 560, right: -140, top: 120, background: 'var(--nb-glow2)', animationDelay: '-8s' }} />
      <div className="blob" style={{ width: 520, height: 520, left: '30%', top: 1000, background: 'var(--nb-glow3)', animationDelay: '-4s' }} />
      {Array.from({ length: 22 }, (_, i) => <span key={i} className="star" style={{ left: `${(i * 37) % 100}%`, top: `${(i * 53) % 100}%`, animationDelay: `-${(i * 0.37).toFixed(1)}s` }} />)}
    </div>
  );
}
