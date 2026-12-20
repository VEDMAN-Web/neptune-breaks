export function Blobs({ a = '#DCD3FF', b = '#FFDCCB', c = '#CFF3E8' }: { a?: string; b?: string; c?: string }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="blob" style={{ width: 620, height: 620, left: -160, top: -200, background: a }} />
      <div className="blob" style={{ width: 560, height: 560, right: -140, top: 120, background: b, animationDelay: '-8s' }} />
      <div className="blob" style={{ width: 520, height: 520, left: '30%', top: 1000, background: c, animationDelay: '-4s' }} />
    </div>
  );
}
