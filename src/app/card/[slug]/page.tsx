import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { cols } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { usd } from '@/lib/money';
import { getContent } from '@/lib/content';
import { pageMeta, JsonLd, productLd, breadcrumbLd } from '@/lib/seo';
import { boxSellers } from '@/server/shop';
import { Shell } from '@/components/v3/Shell';
import { Icon } from '@/components/v3/Icon';
import { Carousel } from '@/components/v3/Carousel';
import { CardTile } from '@/components/v3/CardTile';
import { CardGallery } from '@/components/v3/card/CardGallery';
import { BuyBox } from '@/components/v3/card/BuyBox';
import { Follow } from '@/components/v3/card/Follow';
import { W, H2 } from '@/components/v3/ui';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const l = await (await cols()).listings.findOne({ slug: (await params).slug });
  if (!l || l.status === 'draft') return {};
  return pageMeta('card', `/card/${l.slug}`, {
    title: `${l.title}, ${l.grade}`,
    description: `${l.year} ${l.set} ${l.player}, ${l.grade}, for ${usd(l.priceCents)}. ${l.status === 'active' ? 'In stock, ships tracked in one box.' : 'Sold.'}`,
    image: l.photos?.[0] ?? null,
  });
}

const TRUST_ICON = ['shield', 'truck', 'lock'];
const TrustIcon = ({ i }: { i: number }) => i === 1
  ? <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M1 7h13v10H1zM14 11h4l3 3v3h-7" /><circle cx="5.5" cy="18.5" r="1.8" /><circle cx="17.5" cy="18.5" r="1.8" /></svg>
  : i === 2 ? <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
    : <Icon name={TRUST_ICON[i] ?? 'shield'} size={14} />;

export default async function CardPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = await cols();
  const l = await c.listings.findOne({ slug });
  if (!l || l.status === 'draft') notFound();
  const [u, seller, more, site, comps, sales] = await Promise.all([
    currentUser(),
    c.sellers.findOne({ _id: l.sellerId }),
    c.listings.find({ sellerId: l.sellerId, status: 'active', _id: { $ne: l._id } }).sort({ createdAt: -1 }).limit(10).toArray(),
    getContent('site'),
    // Real sold prices for the same player and grade, oldest first, for the trend line.
    c.listings.find({ player: l.player, grade: l.grade, status: 'sold', soldAt: { $ne: null } }).sort({ soldAt: 1 }).limit(12).toArray(),
    c.orders.countDocuments({ sellerId: l.sellerId, status: 'paid' }),
  ]);
  const ships = u ? (await boxSellers(u._id)).some((s) => s.equals(l.sellerId)) : false;
  const returnTo = `/card/${l.slug}`;
  const pts = comps.map((x) => x.priceCents);
  const trend = pts.length >= 3 ? (() => {
    const lo = Math.min(...pts), hi = Math.max(...pts), span = Math.max(1, hi - lo);
    const xy = pts.map((p, i) => [Math.round((i / (pts.length - 1)) * 380), Math.round(58 - ((p - lo) / span) * 44)]);
    const d = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(' ');
    const pct = Math.round(((pts[pts.length - 1] - pts[0]) / pts[0]) * 100);
    return { d, area: `${d} L380 70 L0 70Z`, pct, from: pts[0], to: pts[pts.length - 1] };
  })() : null;
  const facts: [string, string][] = [['Player', l.player], ['Set', `${l.year} ${l.set}`], ['Sport', l.sport], ['Grade', l.grade], ['Returns', site.returnsShort]];
  const rookie = /\bRC\b|rookie/i.test(l.title);

  return (
    <Shell active="Shop" page="card">
      <JsonLd data={[productLd(l, seller?.name ?? site.name), breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Shop', path: '/shop' }, { name: l.sport, path: `/shop?sport=${encodeURIComponent(l.sport)}` }, { name: l.title, path: returnTo }])]} />
      <div style={{ ...W, paddingTop: 18 }}>
        <nav aria-label="Breadcrumb" style={{ fontSize: 12, color: 'var(--muted)' }}><Link href="/">Home</Link> / <Link href="/shop">Shop</Link> / <Link href={`/shop?sport=${encodeURIComponent(l.sport)}`}>{l.sport}</Link></nav>
        <div className="pgrid" style={{ marginTop: 14 }}>
          <div className="up" style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
            <CardGallery photos={l.photos ?? []} alt={l.title} art={l.art} />
            {trend && (
              <div className="glass" style={{ borderRadius: 14, padding: '12px 16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}><b>Recent sales, {l.grade}</b><span style={{ color: trend.pct >= 0 ? 'var(--teal)' : 'var(--warn)' }}>{trend.pct >= 0 ? '+' : ''}{trend.pct}% over {pts.length} sales</span></div>
                <svg viewBox="0 0 380 70" preserveAspectRatio="none" style={{ display: 'block', width: '100%', height: 56, marginTop: 6 }} role="img" aria-label={`Sold prices from ${usd(trend.from)} to ${usd(trend.to)}`}>
                  <path className="drawLine" d={trend.d} fill="none" stroke="#E8C766" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="460" />
                  <path d={trend.area} fill="url(#g1)" opacity=".25" />
                  <defs><linearGradient id="g1" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#E8C766" /><stop offset="1" stopColor="#E8C766" stopOpacity="0" /></linearGradient></defs>
                </svg>
              </div>
            )}
          </div>
          <div className="up d2" style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
            <div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <span className="bc" style={{ background: 'var(--badge-bg)', color: 'var(--badge-ink)', border: '1px solid var(--line)', padding: '1px 8px', borderRadius: 6, fontSize: 13 }}>{l.grade}</span>
                {rookie && <span className="chip" style={{ height: 24, cursor: 'default' }}>Rookie card</span>}
                <span className="chip" style={{ height: 24, cursor: 'default' }}>{l.status === 'active' ? '1 left' : 'Sold'}</span>
              </div>
              <h1 className="bc" style={{ margin: '10px 0 0', fontSize: 28, lineHeight: 1.05 }}>{l.title}</h1>
              <div style={{ marginTop: 10, display: 'flex', alignItems: 'baseline', gap: 12 }}><span className="bc goldtext" style={{ fontSize: 38, lineHeight: 1 }}>{usd(l.priceCents)}</span></div>
            </div>
            {ships && l.status === 'active' && (
              <div className="glass" style={{ borderRadius: 14, padding: '12px 14px', display: 'flex', gap: 10, alignItems: 'center', fontSize: 12.5, borderColor: 'rgba(var(--teal-rgb),.4)' }}>
                <span style={{ color: 'var(--teal)' }}><Icon name="box" size={18} /></span>
                <span><b>Ships free in your show box.</b> You have an open show box with this seller, so this card goes in the same box.</span>
              </div>
            )}
            <BuyBox listingId={String(l._id)} available={l.status === 'active'} returnTo={returnTo} inCart={!!u?.cart?.some((x) => x.listingId.equals(l._id))} watching={!!u?.watch?.some((w) => w.equals(l._id))} own={!!u?.sellerId?.equals(l.sellerId)} />
            {seller && (
              <div className="glass" style={{ borderRadius: 14, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="gold" style={{ width: 32, height: 32, flex: 'none', borderRadius: '50%', display: 'grid', placeItems: 'center', fontWeight: 700, color: '#0A1030', fontSize: 12 }}>{seller.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase()}</span>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <Link href={`/seller/${seller.slug}`} style={{ fontSize: 13.5, fontWeight: 700 }}>{seller.name}</Link>
                  <div style={{ fontSize: 12, color: 'var(--muted)' }}>{[seller.city, sales ? `${sales.toLocaleString('en-US')} sales` : null, seller.verified ? 'Verified seller' : null].filter(Boolean).join(' · ')}</div>
                </div>
                <Follow sellerId={String(seller._id)} on={!!u?.following?.some((f) => f.equals(seller._id))} returnTo={returnTo} />
              </div>
            )}
            <dl className="glass dl" style={{ borderRadius: 14, padding: '2px 14px', margin: 0 }}>
              {facts.map(([k, v]) => (
                <div key={k} style={{ display: 'flex', justifyContent: 'space-between', gap: 12, padding: '7px 0', borderBottom: '1px solid var(--line)', fontSize: 13 }}><dt style={{ color: 'var(--muted)' }}>{k}</dt><dd style={{ margin: 0, fontWeight: 700, textAlign: 'right' }}>{v}</dd></div>
              ))}
            </dl>
            {l.description && <p className="desc" style={{ margin: 0, fontSize: 13, color: 'var(--muted)' }}>{l.description}</p>}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 14px', fontSize: 12, color: 'var(--muted)' }}>
              {site.cardTrust.map((t, i) => <span key={t} style={{ display: 'flex', gap: 5, alignItems: 'center' }}><span style={{ color: 'var(--teal)' }}><TrustIcon i={i} /></span>{t}</span>)}
            </div>
          </div>
        </div>
        {more.length > 0 && (
          <section className="rv cv" style={{ marginTop: 50 }}>
            <h2 style={{ ...H2, marginTop: 0 }}>More from {seller?.name ?? site.name}</h2>
            <div style={{ marginTop: 16 }}>
              <Carousel label="Cards" padding="6px 4px 10px">
                {more.map((m, i) => <CardTile key={String(m._id)} id={String(m._id)} slug={m.slug} title={m.title} grade={m.grade} price={usd(m.priceCents, { cents: false })} img={m.photos?.[0] ?? null} art={m.art} i={i} width={181} />)}
              </Carousel>
            </div>
          </section>
        )}
      </div>
    </Shell>
  );
}
