import Link from 'next/link';
import { getContent } from '@/lib/content';
import { Logo } from './Logo';

const head: React.CSSProperties = { color: 'var(--ink)', fontSize: 12, letterSpacing: '.08em', textTransform: 'uppercase' };

export async function Footer() {
  const site = await getContent('site');
  return (
    <footer style={{ position: 'relative', marginTop: 64, borderTop: '1px solid var(--line)' }}>
      <div className="ftGrid" style={{ maxWidth: 1200, margin: '0 auto', paddingLeft: 20, paddingRight: 20, paddingTop: 30, paddingBottom: 34, display: 'grid', gridTemplateColumns: '1.4fr 1fr 1fr 1fr', gap: 28, fontSize: 12.5, color: 'var(--muted)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <Logo name={site.name} />
          <p style={{ margin: 0, maxWidth: 340 }}>{site.footerBlurb}</p>
        </div>
        {site.footerColumns.map((c) => (
          <nav key={c.title} aria-label={c.title} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <b style={head}>{c.title}</b>
            {c.links.map((l) => <Link key={l.label} href={l.href}>{l.label}</Link>)}
          </nav>
        ))}
      </div>
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 20px 26px', fontSize: 12, color: 'var(--muted)' }}>© {new Date().getFullYear()} {site.name}</div>
    </footer>
  );
}
