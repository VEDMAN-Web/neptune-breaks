import { Header } from './Header';
import { Footer } from './Footer';
import { Motion } from './Motion';
import { TabBar } from './TabBar';

// Twinkling stars and soft colour glows behind every page. Fixed positions so the server HTML never changes.
const STARS = Array.from({ length: 40 }, (_, i) => ({ left: (i * 37) % 100, top: (i * 53) % 100, size: i % 2 ? 3 : 2, delay: (i * 0.7) % 4, dur: 3 + (i % 4) }));

export function Backdrop() {
  return (
    <div aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'hidden' }}>
      {STARS.map((s, i) => (
        <span key={i} className={i % 3 ? undefined : 'tw'} style={{ opacity: 0.4, position: 'absolute', left: `${s.left}%`, top: `${s.top}%`, width: s.size, height: s.size, borderRadius: 9, background: 'var(--star)', animationDelay: `-${s.delay.toFixed(1)}s`, animationDuration: `${s.dur}s` }} />
      ))}
      <div className="aur" style={{ position: 'absolute', top: -240, right: -180, width: 720, height: 720, borderRadius: '50%', background: 'radial-gradient(circle, var(--glow1), transparent 62%)' }} />
      <div className="aur" style={{ position: 'absolute', top: 300, left: -300, width: 660, height: 660, borderRadius: '50%', background: 'radial-gradient(circle, var(--glow2), transparent 60%)', animationDelay: '-8s' }} />
      <div className="aur" style={{ position: 'absolute', top: 2420, right: -240, width: 700, height: 700, borderRadius: '50%', background: 'radial-gradient(circle, var(--glow3), transparent 62%)', animationDelay: '-14s' }} />
    </div>
  );
}

/** Page frame for every redesigned page: background, header, content, footer. */
export function Shell({ children, active, page, footer = true }: { children: React.ReactNode; active?: string; page?: string; footer?: boolean }) {
  return (
    <div className="nb" style={{ minHeight: '100vh', position: 'relative', overflow: 'clip' }}>
      <Backdrop />
      <div style={{ position: 'relative' }}>
        <Header active={active} />
        <main id="main" className={page ? `pg-${page}` : undefined}>{children}</main>
        {footer && <Footer />}
      </div>
      <TabBar page={page} />
      <Motion />
    </div>
  );
}
