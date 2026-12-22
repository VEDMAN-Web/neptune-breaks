import Link from 'next/link';
import type { Metadata } from 'next';
import { getContent } from '@/lib/content';
import { pageMeta, JsonLd, articleLd, breadcrumbLd } from '@/lib/seo';
import { Shell } from '@/components/v3/Shell';
import { Icon } from '@/components/v3/Icon';
import { W, H2, GOLD_BTN, GHOST_BTN } from '@/components/v3/ui';

export const dynamic = 'force-dynamic';
const PATH = '/how-card-breaks-work';
export async function generateMetadata(): Promise<Metadata> { return pageMeta('guide', PATH, { type: 'article' }); }

const P: React.CSSProperties = { margin: '10px 0 0', maxWidth: 720, fontSize: 15, lineHeight: 1.65, color: 'var(--muted2)', textAlign: 'left' };

/** Beginner guide. All text comes from the content store, so the admin panel can edit it. */
export default async function Guide() {
  const [g, seo, site] = await Promise.all([getContent('guide'), getContent('seo'), getContent('site')]);
  return (
    <Shell page="guide">
      <JsonLd data={[articleLd({ title: g.title, description: seo.pages.guide?.description ?? g.intro, path: PATH, image: seo.defaultImage }, site), breadcrumbLd([{ name: 'Home', path: '/' }, { name: g.title, path: PATH }])]} />
      <article style={{ ...W, maxWidth: 1000, paddingTop: 30 }}>
        <nav aria-label="Breadcrumb" style={{ fontSize: 12, color: 'var(--muted)' }}><Link href="/">Home</Link> / {g.title}</nav>
        <h1 className="bc" style={{ margin: '10px 0 0', fontSize: 'clamp(38px,5vw,60px)', lineHeight: 0.96 }}>{g.title}</h1>
        <p style={{ ...P, fontSize: 17 }}>{g.intro}</p>
        <div style={{ marginTop: 18, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Link href="/breaks" className="btn gold" style={{ ...GOLD_BTN, height: 46, padding: '0 20px' }}>{g.cta}</Link>
          <Link href="/rules" className="btn" style={{ ...GHOST_BTN, height: 46, padding: '0 20px' }}>Read the bidding rules</Link>
        </div>

        <h2 style={{ ...H2, marginTop: 52 }}>{g.stepsTitle}</h2>
        <ol style={{ listStyle: 'none', margin: '18px 0 0', padding: 0, display: 'grid', gap: 10 }}>
          {g.steps.map((s, i) => (
            <li key={s.title} className="glass" style={{ borderRadius: 16, padding: '16px 18px', display: 'grid', gridTemplateColumns: '44px 1fr', gap: 14, alignItems: 'start' }}>
              <span className="gold bc" aria-hidden="true" style={{ width: 40, height: 40, borderRadius: 12, display: 'grid', placeItems: 'center', fontSize: 21, color: '#0A1030' }}>{i + 1}</span>
              <div><h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>{s.title}</h3><p style={{ margin: '3px 0 0', color: 'var(--muted)', textAlign: 'left' }}>{s.text}</p></div>
            </li>
          ))}
        </ol>

        <h2 style={{ ...H2, marginTop: 52 }}>{g.formatsTitle}</h2>
        <p style={P}>{g.formatsText}</p>
        <div className="glass" style={{ marginTop: 16, borderRadius: 16, overflowX: 'auto' }}>
          <table className="guideTable" style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14, textAlign: 'left' }}>
            <thead><tr>{['Format', 'How it works', 'On Neptune Breaks'].map((h) => <th key={h} scope="col" style={{ padding: '12px 18px', fontSize: 12, color: 'var(--muted)', borderBottom: '1px solid var(--line)' }}>{h}</th>)}</tr></thead>
            <tbody>{g.formats.map((f, i) => (
              <tr key={f.name}>{[f.name, f.how, f.here].map((v, k) => k === 0
                ? <th key={k} scope="row" style={{ padding: '13px 18px', fontWeight: 700, borderBottom: i < g.formats.length - 1 ? '1px solid var(--line)' : 0 }}>{v}</th>
                : <td key={k} style={{ padding: '13px 18px', color: k === 2 && i === 0 ? 'var(--teal)' : 'var(--muted2)', fontWeight: k === 2 && i === 0 ? 700 : 400, borderBottom: i < g.formats.length - 1 ? '1px solid var(--line)' : 0 }}>{v}</td>)}</tr>
            ))}</tbody>
          </table>
        </div>

        <h2 style={{ ...H2, marginTop: 52 }}>{g.priceTitle}</h2>
        <p style={P}>{g.priceText}</p>

        <h2 style={{ ...H2, marginTop: 52 }}>{g.tipsTitle}</h2>
        <ul style={{ listStyle: 'none', margin: '16px 0 0', padding: 0, display: 'grid', gap: 10 }}>
          {g.tips.map((t) => <li key={t} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 15 }}><span style={{ color: 'var(--teal)', marginTop: 3 }}><Icon name="check" size={16} stroke={2.6} /></span>{t}</li>)}
        </ul>

        <h2 style={{ ...H2, marginTop: 52 }}>{g.wordsTitle}</h2>
        <dl className="guideWords" style={{ margin: '16px 0 0', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 32px' }}>
          {g.words.map((w) => <div key={w.q} style={{ padding: '12px 0', borderTop: '1px solid var(--line)' }}><dt style={{ fontWeight: 700 }}>{w.q}</dt><dd style={{ margin: '2px 0 0', color: 'var(--muted)' }}>{w.a}</dd></div>)}
        </dl>
        <div style={{ marginTop: 40, display: 'flex', gap: 18, flexWrap: 'wrap', fontSize: 14 }}>
          <Link href="/breaks" className="lnk">{g.cta} →</Link><Link href="/shop" className="lnk">Shop graded singles →</Link>
        </div>
      </article>
    </Shell>
  );
}
