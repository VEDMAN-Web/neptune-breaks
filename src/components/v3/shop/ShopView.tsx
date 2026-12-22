import Link from 'next/link';
import type { Filter } from 'mongodb';
import { cols, type Listing } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { usd } from '@/lib/money';
import { JsonLd, breadcrumbLd, itemListLd } from '@/lib/seo';
import { getContent } from '@/lib/content';
import { boxSellers } from '@/server/shop';
import { Shell } from '@/components/v3/Shell';
import { Icon } from '@/components/v3/Icon';
import { CardTile } from '@/components/v3/CardTile';
import { PriceRange } from '@/components/v3/shop/PriceRange';
import { W } from '@/components/v3/ui';

const SPORTS = ['All', 'Basketball', 'Football', 'Baseball', 'Soccer', 'Pokémon'] as const;
const GRADES = ['Any', 'PSA 10', 'PSA 9', 'BGS', 'Raw'] as const;
const SORTS: [string, string][] = [['new', 'Newest'], ['low', 'Price ↑'], ['high', 'Price ↓']];
const PER = 20;
const LABEL: React.CSSProperties = { fontSize: 11.5, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--muted)', marginBottom: 10 };
const ROW: React.CSSProperties = { padding: '14px 0', borderBottom: '1px solid var(--line)' };

export type SP = { q?: string; sport?: string; grade?: string; sort?: string; page?: string; min?: string; max?: string; box?: string };

/** The shop, for all sports or one sport at /shop/football and so on. */
export async function ShopView({ sp, sportSlug }: { sp: SP; sportSlug?: string }) {
  const c = await cols();
  const [user, site, sportPages] = await Promise.all([currentUser(), getContent('site'), getContent('shopSports')]);
  const sportPage = sportSlug ? sportPages[sportSlug] : undefined;
  const q = (sp.q ?? '').trim().slice(0, 60);
  const sport = sportPage?.sport ?? (SPORTS.includes(sp.sport as (typeof SPORTS)[number]) ? sp.sport! : 'All');
  const grade = GRADES.includes(sp.grade as (typeof GRADES)[number]) ? sp.grade! : 'Any';
  const sort = SORTS.some(([k]) => k === sp.sort) ? sp.sort! : 'new';
  const min = Math.max(0, Number(sp.min) || 0), max = Math.max(0, Number(sp.max) || 0);
  const sellers = sp.box === '1' && user ? await boxSellers(user._id) : null;

  const base: Filter<Listing> = { status: 'active' };
  if (q) base.$text = { $search: q };
  const filter: Filter<Listing> = { ...base };
  if (sport !== 'All') filter.sport = sport as Listing['sport'];
  if (grade === 'Raw') filter.grade = { $regex: /^raw$/i };
  else if (grade !== 'Any') filter.grade = { $regex: new RegExp(`^${grade.replace(/\s+/g, '\\s*')}`, 'i') };
  if (min || max) filter.priceCents = { ...(min ? { $gte: min * 100 } : {}), ...(max ? { $lte: max * 100 } : {}) };
  if (sellers) filter.sellerId = { $in: sellers };

  const order: Record<string, 1 | -1> = sort === 'low' ? { priceCents: 1 } : sort === 'high' ? { priceCents: -1 } : { createdAt: -1 };
  const [total, bySport, bounds, liveShow] = await Promise.all([
    c.listings.countDocuments(filter),
    c.listings.aggregate<{ _id: string; n: number }>([{ $match: base }, { $group: { _id: '$sport', n: { $sum: 1 } } }]).toArray(),
    c.listings.aggregate<{ lo: number; hi: number }>([{ $match: { status: 'active' } }, { $group: { _id: null, lo: { $min: '$priceCents' }, hi: { $max: '$priceCents' } } }]).toArray(),
    c.shows.findOne({ status: 'live' }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PER));
  const page = Math.min(pages, Math.max(1, Number(sp.page) || 1));
  const items = await c.listings.find(filter).sort(order).skip((page - 1) * PER).limit(PER).toArray();
  const counts = Object.fromEntries(bySport.map((x) => [x._id, x.n]));
  const all = bySport.reduce((a, x) => a + x.n, 0);
  const lo = Math.floor((bounds[0]?.lo ?? 0) / 100), hi = Math.ceil((bounds[0]?.hi ?? 100000) / 100);

  const href = (patch: Partial<SP>) => {
    const next: Record<string, string | undefined> = { ...sp, page: undefined, sport: sport === 'All' ? undefined : sport, ...patch };
    // Sports with their own page get a clean address: /shop/football.
    const slug = Object.keys(sportPages).find((k) => sportPages[k].sport === next.sport);
    if (slug) delete next.sport;
    const qs = new URLSearchParams(Object.entries(next).filter(([, v]) => v) as [string, string][]).toString();
    return `/shop${slug ? `/${slug}` : ''}${qs ? `?${qs}` : ''}`;
  };
  const active: { label: string; clear: string }[] = [];
  if (q) active.push({ label: `“${q}”`, clear: href({ q: undefined }) });
  if (sport !== 'All') active.push({ label: sport, clear: href({ sport: undefined }) });
  if (grade !== 'Any') active.push({ label: grade, clear: href({ grade: undefined }) });
  if (min || max) active.push({ label: `$${min || lo} to $${max || hi}`, clear: href({ min: undefined, max: undefined }) });
  if (sellers) active.push({ label: 'Ships in my box', clear: href({ box: undefined }) });
  const from = total ? (page - 1) * PER + 1 : 0;

  return (
    <Shell active="Shop" page="shop">
      <JsonLd data={breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Shop', path: '/shop' }, ...(sportPage ? [{ name: sportPage.title, path: `/shop/${sportSlug}` }] : [])])} />
      {items.length > 0 && <JsonLd data={itemListLd(items.map((l) => ({ name: l.title, path: `/card/${l.slug}` })))} />}
      <div style={{ ...W, paddingTop: 22 }}>
        {liveShow && (
          <div className="glass up shopLive" style={{ borderRadius: 14, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 12, fontSize: 13, flexWrap: 'wrap' }}>
            <span className="bc ring" style={{ background: 'var(--live)', color: '#fff', padding: '1px 8px', borderRadius: 6, fontSize: 12, letterSpacing: '.08em' }}>Live</span>
            <b className="shopLiveT">{liveShow.title}<span className="hideSm"> is live</span></b>
            <span className="desc hideSm" style={{ color: 'var(--muted)' }}>Win a spot, then add singles from the same seller. They ship free in your box.</span>
            <Link href={`/live/${liveShow.slug}`} className="lnk" style={{ marginLeft: 'auto' }}>Watch now →</Link>
          </div>
        )}
        <div className="shopHead" style={{ marginTop: 22, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
          <div>
            <nav aria-label="Breadcrumb" style={{ fontSize: 12, color: 'var(--muted)' }}><Link href="/">Home</Link> / {sportPage ? <><Link href="/shop">Shop</Link> / {sportPage.sport}</> : 'Shop'}</nav>
            <h1 style={{ margin: 0, fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 700, fontSize: 34, textTransform: 'uppercase', letterSpacing: '.02em', lineHeight: 1, marginTop: 6 }}>{sportPage?.title ?? site.shopTitle}</h1>
            <p style={{ margin: '8px 0 0', maxWidth: 560, fontSize: 13.5, color: 'var(--muted)', textAlign: 'left' }}>{sportPage?.text ?? site.shopText}</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            {active.map((a) => (
              <Link key={a.label} href={a.clear} className="chip pop" aria-label={`Remove filter ${a.label}`} style={{ color: 'var(--ink)' }}>{a.label}<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></Link>
            ))}
            <span style={{ fontSize: 12.5, color: 'var(--muted)' }}>{total} card{total === 1 ? '' : 's'}</span>
            <div style={{ display: 'flex', padding: 3, borderRadius: 11, background: 'var(--soft)', border: '1px solid var(--line)' }} role="group" aria-label="Sort">
              {SORTS.map(([k, l]) => (
                <Link key={k} href={href({ sort: k === 'new' ? undefined : k })} aria-current={sort === k ? 'true' : undefined} style={{ display: 'inline-flex', alignItems: 'center', height: 30, padding: '0 12px', borderRadius: 8, fontSize: 12.5, fontWeight: 600, transition: 'all .25s', ...(sort === k ? { background: 'var(--ink)', color: 'var(--bg)' } : { color: 'var(--muted)' }) }}>{l}</Link>
              ))}
            </div>
          </div>
        </div>

        <div className="shopGrid" style={{ marginTop: 18, display: 'grid', gridTemplateColumns: '210px 1fr', gap: 26, alignItems: 'start' }}>
          <div className="phoneFilters">
            <div className="sportRow">
              {SPORTS.filter((s) => s === 'All' || counts[s]).map((s) => <Link key={s} href={href({ sport: s === 'All' ? undefined : s })} className={`chip${sport === s ? ' on' : ''}`} aria-current={sport === s ? 'true' : undefined}>{s}</Link>)}
            </div>
          </div>
          {/* Filters open under this button on phones. The key closes them again once a filter is picked. */}
          <input key={`${sport}${grade}${min}${max}${q}`} type="checkbox" id="shop-filters" className="sr filterChk" />
          <label htmlFor="shop-filters" className="filterBtn"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M7 12h10M10 17h4" /></svg>Search and filter{active.length > 0 ? ` (${active.length})` : ''}</label>
          <aside className="glass up d1 shopAside" style={{ position: 'sticky', top: 76, borderRadius: 16, padding: '4px 16px 14px' }} aria-label="Filters">
            <form action={sportSlug ? `/shop/${sportSlug}` : '/shop'} role="search" style={{ ...ROW }}>
              <div style={LABEL}>Search</div>
              {Object.entries(sp).filter(([k, v]) => k !== 'q' && k !== 'page' && v).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
              <label htmlFor="shop-q" className="sr">Search cards</label>
              <input id="shop-q" name="q" type="search" defaultValue={q} placeholder="Player, set, year" style={{ width: '100%', height: 34, borderRadius: 9, border: '1px solid var(--line)', background: 'var(--soft)', color: 'var(--ink)', padding: '0 10px', fontSize: 13, outline: 'none' }} />
            </form>
            <div style={ROW}>
              <div style={LABEL}>Sport</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {SPORTS.filter((s) => s === 'All' || counts[s]).map((s) => {
                  const on = sport === s;
                  return (
                    <Link key={s} href={href({ sport: s === 'All' ? undefined : s })} aria-current={on ? 'true' : undefined} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', padding: '7px 10px', borderRadius: 9, fontSize: 13, transition: 'all .2s', ...(on ? { background: 'rgba(232,199,102,.16)', color: 'var(--gold-ink)', fontWeight: 700 } : { color: 'var(--ink)' }) }}>
                      <span>{s}</span><span style={{ fontSize: 11, color: 'var(--muted)' }}>{s === 'All' ? all : counts[s] ?? 0}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
            <div style={ROW}>
              <div style={LABEL}>Grade</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {GRADES.map((g) => <Link key={g} href={href({ grade: g === 'Any' ? undefined : g })} className={`chip${grade === g ? ' on' : ''}`} aria-current={grade === g ? 'true' : undefined}>{g}</Link>)}
              </div>
            </div>
            <div style={ROW}>
              <div style={LABEL}>Price</div>
              <PriceRange lo={lo} hi={Math.max(hi, lo + 1)} min={min || lo} max={max || hi} />
            </div>
            {user && (
              <div style={ROW}>
                <div style={LABEL}>Ships</div>
                <Link href={href({ box: sellers ? undefined : '1' })} role="checkbox" aria-checked={!!sellers} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                  <span className={sellers ? 'gold' : ''} style={{ width: 16, height: 16, borderRadius: 5, display: 'grid', placeItems: 'center', color: '#0A1030', border: sellers ? 0 : '1.5px solid var(--line)' }}>{sellers && <Icon name="check" size={12} stroke={3} color="#0A1030" />}</span>
                  Free with my show box
                </Link>
              </div>
            )}
            {active.length > 0 && <Link href="/shop" className="lnk" style={{ display: 'inline-block', marginTop: 12, fontSize: 12.5 }}>Clear all filters</Link>}
          </aside>

          <div>
            {items.length > 0 ? (
              <div className="rvs in tileGrid" style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 14 }}>
                {items.map((l, i) => <CardTile key={String(l._id)} id={String(l._id)} slug={l.slug} title={l.title} grade={l.grade} price={usd(l.priceCents, { cents: false })} img={l.photos?.[0] ?? null} art={l.art} i={(page - 1) * PER + i} eager={i < 5} />)}
              </div>
            ) : (
              <div className="glass pop" style={{ borderRadius: 16, padding: 40, textAlign: 'center', color: 'var(--muted)' }}>Nothing matches all of those filters right now. <Link href="/shop" className="lnk">See every card</Link></div>
            )}
            {pages > 1 && (
              <nav aria-label="Pages" style={{ marginTop: 22, paddingTop: 16, borderTop: '1px solid var(--line)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 12.5, color: 'var(--muted)' }}>Showing {from} to {from + items.length - 1} of {total}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Link href={href({ page: String(Math.max(1, page - 1)) })} className="arrow" aria-label="Previous page" aria-disabled={page === 1} style={{ opacity: page === 1 ? 0.4 : 1, pointerEvents: page === 1 ? 'none' : undefined }}><Icon name="left" size={16} stroke={2.2} /></Link>
                  {Array.from({ length: pages }, (_, k) => k + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 2).map((n, k, arr) => (
                    <span key={n} style={{ display: 'contents' }}>
                      {k > 0 && n - arr[k - 1] > 1 && <span style={{ color: 'var(--muted)' }}>…</span>}
                      <Link href={href({ page: n === 1 ? undefined : String(n) })} className={`chip${n === page ? ' on' : ''}`} aria-current={n === page ? 'page' : undefined} aria-label={`Page ${n}`} style={{ minWidth: 34, justifyContent: 'center', padding: 0 }}>{n}</Link>
                    </span>
                  ))}
                  <Link href={href({ page: String(Math.min(pages, page + 1)) })} className="arrow" aria-label="Next page" aria-disabled={page === pages} style={{ opacity: page === pages ? 0.4 : 1, pointerEvents: page === pages ? 'none' : undefined }}><Icon name="right" size={16} stroke={2.2} /></Link>
                </div>
              </nav>
            )}
          </div>
        </div>
      </div>
    </Shell>
  );
}
