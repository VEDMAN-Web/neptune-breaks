import Link from 'next/link';
import type { Metadata } from 'next';
import { cols } from '@/lib/db';
import { currentUser } from '@/lib/auth';
import { upcomingShows } from '@/lib/queries';
import { getContent } from '@/lib/content';
import { usd } from '@/lib/money';
import { showWhen } from '@/lib/time';
import { pageMeta, JsonLd, orgLd, siteLd, faqLd, eventLd } from '@/lib/seo';
import { Shell } from '@/components/v3/Shell';
import { Icon } from '@/components/v3/Icon';
import { Carousel } from '@/components/v3/Carousel';
import { Countdown } from '@/components/v3/Countdown';
import { startsIn } from '@/components/v3/countdownText';
import { Remind } from '@/components/v3/Remind';
import { LiveProvider, type LiveState } from '@/components/v3/live/LiveContext';
import { HeroPlayer, type RecentSale } from '@/components/v3/home/HeroPlayer';
import { Stats } from '@/components/v3/home/Stats';
import { SpotBoard, type BoardSpot } from '@/components/v3/home/SpotBoard';
import { Singles, type SingleCard } from '@/components/v3/home/Singles';
import { HashType, Receipt } from '@/components/v3/home/FairBits';
import { W, EYEBROW, H2, GOLD_BTN } from '@/components/v3/ui';
import Image from 'next/image';

// Live data changes every second; the page itself is rendered fresh, content text is cached.
export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return pageMeta('home', '/');
}

const AV = ['#E8C766', '#34D8C8', '#B9A6FF', '#FFB3C7', '#9EF0E4'];
const KIND: Record<string, string> = { team: 'Team break', singles: 'Singles auction' };
const STEP_ICONS = [
  <path key="0" d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />,
  <path key="1" d="M13 2L4 14h7l-1 8 9-12h-7z" />,
  <path key="2" d="M7 4.5v15l13-7.5z" fill="currentColor" />,
  <><path key="3a" d="M21 8l-9-5-9 5 9 5 9-5z" /><path key="3b" d="M3 8v8l9 5 9-5V8" /><path key="3c" d="M12 13v8" /></>,
];
const TRUST_ICONS = ['shield', 'box', 'list'];
const initials = (name: string) => name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || 'NB';

export default async function Home() {
  const c = await cols();
  const [home, site, shows, user, listings, singlesTotal, sold, draw] = await Promise.all([
    getContent('home'), getContent('site'), upcomingShows(8), currentUser(),
    c.listings.find({ status: 'active' }).sort({ createdAt: -1 }).limit(16).toArray(),
    c.listings.countDocuments({ status: 'active' }),
    c.items.find({ status: 'sold', finalCents: { $ne: null } }).sort({ createdAt: -1 }).limit(12).toArray(),
    c.giveaways.findOne({}, { sort: { createdAt: -1 } }),
  ]);
  const now = Date.now();
  const live = shows.find((s) => s.status === 'live') ?? null;
  const next = live ?? shows[0] ?? null;
  const reminders = new Set((user?.reminders ?? []).map(String));

  // The show on the hero stage and the spot board: the live team break, or else the next one.
  const heroDoc = next ? await c.shows.findOne({ slug: next.slug }) : null;
  const boardCard = shows.find((s) => s.status === 'live' && s.format === 'team') ?? shows.find((s) => s.format === 'team') ?? null;
  const boardDoc = boardCard ? (boardCard.slug === heroDoc?.slug ? heroDoc : await c.shows.findOne({ slug: boardCard.slug })) : null;
  const [boardItems, onBlock] = await Promise.all([
    boardDoc ? c.items.find({ showId: boardDoc._id, spotKey: { $ne: null } }).toArray() : [],
    live && heroDoc ? c.items.find({ showId: heroDoc._id }).sort({ createdAt: -1 }).limit(1).next() : null,
  ]);
  const bySpot = new Map(boardItems.map((i) => [i.spotKey, i]));
  const board: BoardSpot[] = (boardDoc?.spots ?? []).map((sp) => {
    const it = bySpot.get(sp.key);
    return { key: sp.key, name: sp.name, state: it?.status === 'sold' ? 'sold' : it?.status === 'live' ? 'now' : 'open', cents: it?.finalCents ?? it?.currentCents ?? null };
  });

  const photos = listings.flatMap((l) => (l.photos?.[0] ? [l.photos[0]] : []));
  const heroPhotos = (heroDoc?.cover ? [heroDoc.cover] : []).concat(photos).slice(0, 3);
  const recent: RecentSale[] = sold.slice(0, 5).map((s) => ({ name: s.name, cents: s.finalCents ?? 0, who: s.leaderName ?? 'bidder' }));
  const ticker = sold.map((s) => ({ name: s.name, price: usd(s.finalCents ?? 0), who: s.leaderName ?? 'a bidder' }));

  const initial: LiveState = {
    showId: live ? live.id : null, slug: live?.slug ?? null, live: !!live, viewers: 0, skew: 0,
    item: onBlock ? { id: String(onBlock._id), name: onBlock.name, spotKey: onBlock.spotKey, status: onBlock.status, currentCents: onBlock.currentCents, minNextCents: null, leaderName: onBlock.leaderName, endsAt: onBlock.endsAt.getTime(), bidCount: onBlock.bidCount } : null,
    bids: [], sold: Object.fromEntries(board.filter((b) => b.state === 'sold').map((b) => [b.key, b.cents])),
  };

  const thisWeek = shows.filter((s) => s.startsAt.getTime() < now + 7 * 864e5).length;
  const stats = home.stats.map((s) => (s.value === 'live' ? { ...s, idle: { value: String(thisWeek), label: thisWeek === 1 ? 'show on this week' : 'shows on this week' } } : s));

  const singles: SingleCard[] = listings.slice(0, 12).map((l) => ({ id: String(l._id), slug: l.slug, title: l.title, sport: l.sport, grade: l.grade, price: usd(l.priceCents, { cents: false }), img: l.photos?.[0] ?? null, art: l.art }));
  const sports = home.singlesSports.filter((s) => s === 'All' || listings.some((l) => l.sport === s));
  const lockCode = (draw?.commitment ?? '7f3a9c21e84b06d5f2a17c93be4d0a68').slice(0, 32);
  const liveHref = live ? `/live/${live.slug}` : next ? `/show/${next.slug}` : '/#upnext';

  return (
    <Shell active="Live" page="home">
      <JsonLd data={[orgLd(site), siteLd(site), faqLd(home.faqs), ...shows.slice(0, 6).map((s) => eventLd(s, site))]} />
      <LiveProvider initial={initial}>
        {/* Hero */}
        <section className="heroGrid" style={{ ...W, paddingTop: 52, paddingBottom: 44, display: 'grid', gridTemplateColumns: '1fr 1.08fr', gap: 44, alignItems: 'center' }}>
          <div>
            {next && (
              <Link href={liveHref} className="up glass" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '4px 12px 4px 4px', borderRadius: 99, fontSize: 12, fontWeight: 600, maxWidth: '100%' }}>
                <span className={`bc${live ? ' ring' : ''}`} style={{ background: live ? 'var(--live)' : '#E8C766', color: live ? '#fff' : '#0A1030', fontSize: 12, letterSpacing: '.08em', padding: '1px 8px', borderRadius: 99, flex: 'none' }}>{live ? home.liveBadge : 'Next'}</span>
                <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{live ? `${live.sellerName} is breaking ${live.title}` : `${next.title} · ${showWhen(next.startsAt, next.status)}`}</span>
                <span style={{ color: 'var(--muted)', flex: 'none' }}><Icon name="right" size={13} /></span>
              </Link>
            )}
            <h1 className="bc" style={{ margin: '18px 0 0', fontSize: 'clamp(50px,5.4vw,74px)', lineHeight: 0.94 }}>
              <span className="line"><span>{home.heroLine1}</span></span>
              <span className="line"><span className="goldtext" style={{ animation: 'lineUp 1s cubic-bezier(.23,1,.32,1) .12s both, gShift 6s ease-in-out infinite' }}>{home.heroLine2}</span></span>
            </h1>
            <p className="up d3" style={{ margin: '16px 0 0', maxWidth: 480, fontSize: 15, color: 'var(--muted)', hyphens: 'manual', WebkitHyphens: 'manual' }}>{home.heroText}</p>
            <div className="up d4 heroBtns" style={{ marginTop: 22, maxWidth: 480, display: 'grid', gridTemplateColumns: '1.55fr 1fr', gap: 10 }}>
              <Link href={liveHref} className="btn cta2" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, fontWeight: 700, fontSize: 15, borderRadius: 999, padding: '0 8px', height: 54, whiteSpace: 'nowrap', color: '#1A1405' }}>
                <span className="ctaLive" aria-hidden="true"><span className="dot ring" /></span>
                <span style={{ letterSpacing: '.01em' }}>{live ? home.heroCta : home.heroCtaIdle}</span>
                <span className="ctaGo" aria-hidden="true"><Icon name="arrow" size={16} stroke={2.4} /></span>
              </Link>
              <Link href="/shop" className="btn" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, whiteSpace: 'nowrap', color: 'var(--ink)', background: 'var(--glass-bg)', border: '1px solid var(--line)', fontWeight: 600, width: '100%', height: 54, padding: '0 24px', fontSize: 15, borderRadius: 999 }}>{home.heroCta2}</Link>
            </div>
            <div className="up d5 trustRow" style={{ marginTop: 24, maxWidth: 480, display: 'flex', justifyContent: 'space-between', gap: 8, whiteSpace: 'nowrap', fontSize: 11.5, color: 'var(--muted)' }}>
              {home.trust.map((t, i) => (
                <span key={t} style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ color: 'var(--teal)' }}><Icon name={TRUST_ICONS[i % 3]} size={15} /></span>{t}</span>
              ))}
            </div>
          </div>
          <HeroPlayer show={heroDoc ? { slug: heroDoc.slug, title: heroDoc.title, startsAt: heroDoc.startsAt.getTime(), spots: heroDoc.spots.map((s) => ({ key: s.key, name: s.name })) } : null} photos={heroPhotos} recent={recent} upcoming={shows.map((s) => ({ title: s.title, when: showWhen(s.startsAt, s.status), href: s.status === 'live' ? `/live/${s.slug}` : `/show/${s.slug}` }))} />
        </section>

        {/* Sold ticker */}
        {ticker.length > 0 && (
          <div className="glass" style={{ borderLeft: 0, borderRight: 0, borderRadius: 0, overflow: 'hidden', padding: '11px 0', WebkitMaskImage: 'linear-gradient(90deg,transparent,#000 6%,#000 94%,transparent)', maskImage: 'linear-gradient(90deg,transparent,#000 6%,#000 94%,transparent)' }} aria-label="Recently sold">
            <div className="marq" style={{ display: 'flex', width: 'max-content', fontSize: 13 }}>
              {ticker.concat(ticker).map((t, i) => (
                <span key={i} aria-hidden={i >= ticker.length || undefined} style={{ display: 'inline-flex', alignItems: 'center', gap: 9, padding: '0 22px', whiteSpace: 'nowrap' }}>
                  <span className="bc" style={{ color: 'var(--teal)', letterSpacing: '.1em', fontSize: 13 }}>Sold</span><b>{t.name}</b>
                  <span className="bc goldtext" style={{ fontSize: 18 }}>{t.price}</span><span style={{ color: 'var(--muted)' }}>to {t.who}</span>
                  <span style={{ width: 4, height: 4, borderRadius: '50%', background: '#E8C766', marginLeft: 14 }} />
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Up next */}
        <section id="upnext" className="rv" style={{ ...W, marginTop: 56, scrollMarginTop: 80 }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
            <div><div style={EYEBROW}>{home.nextEyebrow}</div><h2 style={H2}>{home.nextTitle}</h2></div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Link href="/#upnext" className="lnk" style={{ fontSize: 13 }}>{home.nextLink}</Link></div>
          </div>
          <div style={{ marginTop: 18 }}>
            {shows.length === 0 ? (
              <div className="glass" style={{ borderRadius: 16, padding: 24, color: 'var(--muted)' }}>No shows scheduled right now. Check back soon, or shop singles.</div>
            ) : (
              <Carousel label="Shows">
                {shows.map((s, i) => {
                  const isLive = s.status === 'live';
                  const a = s.cover ?? photos[(i * 2) % Math.max(1, photos.length)];
                  const b = photos[(i * 2 + 1) % Math.max(1, photos.length)];
                  return (
                    <article key={s.id} className="glass edge card" style={{ flex: '0 0 279px', borderRadius: 16, padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <Link href={isLive ? `/live/${s.slug}` : `/show/${s.slug}`} aria-label={s.title} style={{ position: 'relative', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 6, height: 118, borderRadius: 11, overflow: 'hidden', paddingBottom: 9, background: 'var(--thumb-bg)' }}>
                        {[a, b].filter(Boolean).map((src, k) => (
                          <Image key={k} className="tilt" src={src!} alt="" width={56} height={78} sizes="56px" loading="lazy" style={{ width: 56, height: 'auto', aspectRatio: '5/7', objectFit: 'cover', borderRadius: 5, transform: `rotate(${k ? 7 : -7}deg)`, boxShadow: 'var(--thumb-shadow)' }} />
                        ))}
                        <span className="bc" style={{ position: 'absolute', left: 8, top: 8, fontSize: 12, letterSpacing: '.06em', padding: '1px 7px', borderRadius: 6, ...(isLive ? { background: 'var(--live)', color: '#fff' } : { background: 'var(--chip-bg)', color: 'var(--gold-ink)', border: '1px solid var(--gold-line3)' }) }}>
                          {isLive ? 'Live now' : <Countdown at={s.startsAt.getTime()} initial={startsIn(s.startsAt.getTime(), now)} />}
                        </span>
                      </Link>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <span className="bc" style={{ color: 'var(--teal)', fontSize: 14, letterSpacing: '.05em' }}>{isLive ? 'LIVE NOW' : showWhen(s.startsAt, s.status)}</span>
                        <span style={{ fontSize: 11, color: 'var(--muted)', border: '1px solid var(--line)', padding: '1px 8px', borderRadius: 99, whiteSpace: 'nowrap' }}>{KIND[s.format] ?? 'Show'}</span>
                      </div>
                      <Link href={isLive ? `/live/${s.slug}` : `/show/${s.slug}`} style={{ fontWeight: 600, fontSize: 14, lineHeight: 1.3, minHeight: 36 }}>{s.title}</Link>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 'auto' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, color: 'var(--muted)', minWidth: 0 }}>
                          <span style={{ width: 24, height: 24, borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: 10, fontWeight: 700, color: '#0A1030', background: AV[i % AV.length], flex: 'none' }}>{initials(s.sellerName)}</span>
                          <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{s.sellerName}</span>
                        </span>
                        {isLive
                          ? <Link href={`/live/${s.slug}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600, padding: '0 10px', height: 32, borderRadius: 9, whiteSpace: 'nowrap', background: 'linear-gradient(135deg,#FFF1B8,#E8C766 40%,#B8912F)', color: '#0A1030' }}><Icon name="bell" size={13} />Join now</Link>
                          : <Remind showId={s.id} on={reminders.has(s.id)} />}
                      </div>
                    </article>
                  );
                })}
              </Carousel>
            )}
          </div>
        </section>

        {/* Stats strip */}
        <section style={{ ...W, marginTop: 44 }}>
          <Stats items={stats} />
        </section>

        {/* Spot board */}
        {board.length > 0 && boardCard && (
          <section id="spots" className="rv" style={{ ...W, marginTop: 56 }}>
            <SpotBoard spots={board} href={boardCard.status === 'live' ? `/live/${boardCard.slug}` : `/show/${boardCard.slug}`}
              label={`${boardCard.status === 'live' ? 'Live now' : showWhen(boardCard.startsAt, boardCard.status)} · ${boardCard.title}`}
              title={home.boardTitle} text={home.boardText} cta={home.boardCta} />
          </section>
        )}

        {/* Fresh singles */}
        {singles.length > 0 && (
          <section className="rv cv" style={{ ...W, marginTop: 56 }}>
            <Singles cards={singles} sports={sports} eyebrow={home.singlesEyebrow} title={home.singlesTitle} linkLabel={`${home.singlesLink}`} total={singlesTotal} />
          </section>
        )}

        {/* Four steps */}
        <section className="rv cv" style={{ ...W, marginTop: 64, textAlign: 'center' }}>
          <div style={EYEBROW}>{home.stepsEyebrow}</div>
          <h2 style={H2}>{home.stepsTitle}</h2>
          <div className="stepsGrid" style={{ position: 'relative', marginTop: 34, display: 'grid', gridTemplateColumns: `repeat(${home.steps.length},1fr)`, gap: 20 }}>
            <div aria-hidden="true" className="stepsLine" style={{ position: 'absolute', left: '12.5%', right: '12.5%', top: 30, height: 2, background: 'var(--line)' }}><div className="howFill" style={{ height: '100%', background: 'linear-gradient(90deg,var(--teal),#E8C766)' }} /></div>
            {home.steps.map((st, i) => (
              <div key={i} style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                <span className={`hw hw${i % 4}`}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{STEP_ICONS[i % 4]}</svg></span>
                <span className="bc" style={{ fontSize: 12, color: 'var(--muted)', letterSpacing: '.1em' }}>Step {String(i + 1).padStart(2, '0')}</span>
                <b style={{ fontSize: 15 }}>{st.title}</b>
                <span className="desc" style={{ maxWidth: 220, fontSize: 12.5, color: 'var(--muted)' }}>{st.text}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Fair by design */}
        <section id="fair" className="rv cv" style={{ ...W, marginTop: 64 }}>
          <div style={EYEBROW}>{home.fairEyebrow}</div>
          <h2 style={H2}>{home.fairTitle}</h2>
          <div className="rvs fairGrid" style={{ marginTop: 20, display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 14 }}>
            <div className="glass edge card" style={{ borderRadius: 16, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="fbStage" aria-hidden="true">
                <div style={{ position: 'relative', width: 64, height: 64, borderRadius: 18, display: 'grid', placeItems: 'center', background: 'var(--glass-bg)', border: '1px solid var(--gold-line3)', boxShadow: 'var(--glass-shadow)', flex: 'none', color: 'var(--teal)' }}>
                  <span className="now" style={{ position: 'absolute', inset: 0, borderRadius: 'inherit' }} />
                  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path className="fbLock" d="M8 11V7a4 4 0 0 1 8 0v4" /><rect x="5" y="11" width="14" height="10" rx="2.5" /><path d="M12 15v2" /></svg>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 7, fontSize: 12, fontWeight: 600 }}>
                  {['Code locked', 'Winner drawn', 'Anyone can check'].map((t, k) => (
                    <span key={t} className={`fbS${k + 1}`} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{ width: 18, height: 18, borderRadius: '50%', display: 'grid', placeItems: 'center', background: k === 2 ? '#E8C766' : 'var(--teal)', color: k === 2 ? '#0A1030' : 'var(--bg)', flex: 'none' }}><Icon name="check" size={10} stroke={3.5} /></span>{t}
                    </span>
                  ))}
                </div>
              </div>
              <b style={{ fontSize: 15 }}>{home.fairCards[0]?.title}</b>
              <span className="desc" style={{ fontSize: 12.5, color: 'var(--muted)' }}>{home.fairCards[0]?.text}</span>
              <HashType code={lockCode} />
              {draw && home.fairCards[0]?.link && <Link href={`/fair/${String(draw._id)}`} className="lnk" style={{ fontSize: 12.5, marginTop: 'auto' }}>{home.fairCards[0].link} →</Link>}
            </div>
            <div className="glass edge card" style={{ borderRadius: 16, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="fbStage" aria-hidden="true">
                <div style={{ position: 'relative', width: 58, height: 58, flex: 'none', display: 'grid', placeItems: 'center' }}>
                  <svg className="spin" width="50" height="50" viewBox="0 0 24 24" fill="none" stroke="#E8C766" strokeWidth="1.3" style={{ animationDuration: '2.6s' }}><circle cx="12" cy="12" r="9" /><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4" opacity=".45" /></svg>
                  <svg style={{ position: 'absolute', inset: 0 }} width="58" height="58" viewBox="0 0 24 24" fill="none" stroke="var(--live)" strokeWidth="2.2" strokeLinecap="round"><circle cx="12" cy="12" r="10.5" /><path className="fbSlash" d="M4.6 19.4L19.4 4.6" /></svg>
                </div>
                <Icon name="arrow" size={18} style={{ color: 'var(--muted)', flex: 'none' }} />
                <div style={{ display: 'flex', gap: 6, flex: 1, minWidth: 0, maxWidth: 190 }}>
                  {[['DAL', '#5B45F0,#2C1E8F'], ['MIA', '#D1335B,#7E1636'], ['KC', '#0A7D70,#064A43']].map(([t, g], k) => (
                    <span key={t} style={{ position: 'relative', flex: 1, minWidth: 0, height: 62, borderRadius: 9, display: 'grid', placeItems: 'center', background: `linear-gradient(160deg,${g})`, color: '#fff', boxShadow: 'var(--thumb-shadow)' }}>
                      <span className="bc fbCode" style={{ fontSize: 17, letterSpacing: '.04em', animationDelay: `${k * 0.25}s` }}>{t}</span>
                      <span className="bc fbQ" style={{ position: 'absolute', inset: 0, borderRadius: 'inherit', display: 'grid', placeItems: 'center', background: 'var(--panel)', border: '1.5px dashed var(--line)', color: 'var(--muted)', fontSize: 24, animationDelay: `${k * 0.25}s` }}>?</span>
                    </span>
                  ))}
                </div>
              </div>
              <b style={{ fontSize: 15 }}>{home.fairCards[1]?.title}</b>
              <span className="desc" style={{ fontSize: 12.5, color: 'var(--muted)' }}>{home.fairCards[1]?.text}</span>
            </div>
            <div className="glass edge card" style={{ borderRadius: 16, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="fbStage" style={{ flexDirection: 'column', alignItems: 'stretch', justifyContent: 'flex-start', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span className="gold shine" aria-hidden="true" style={{ position: 'relative', width: 42, height: 28, borderRadius: 6, flex: 'none', boxShadow: 'var(--thumb-shadow)' }}><span style={{ position: 'absolute', left: 7, top: 9, width: 10, height: 8, borderRadius: 2, background: 'rgba(10,16,48,.35)' }} /></span>
                  <span style={{ flex: 1, minWidth: 0, fontSize: 12, fontWeight: 600, lineHeight: 1.3 }}>Saved card<span style={{ display: 'block', fontSize: 11, fontWeight: 500, color: 'var(--muted)' }}>Charged when the show ends</span></span>
                  <span className="bc fbStamp" style={{ fontSize: 13, letterSpacing: '.08em', color: 'var(--teal)', border: '2px solid var(--teal)', borderRadius: 6, padding: '0 7px', whiteSpace: 'nowrap' }}>1 charge</span>
                </div>
                <Receipt lines={home.fairReceipt} />
              </div>
              <b style={{ fontSize: 15 }}>{home.fairCards[2]?.title}</b>
              <span className="desc" style={{ fontSize: 12.5, color: 'var(--muted)' }}>{home.fairCards[2]?.text}</span>
            </div>
          </div>
        </section>

        {/* Sell band */}
        <section className="rv cv" style={{ ...W, marginTop: 56 }}>
          <div className="edge sellBand" style={{ position: 'relative', overflow: 'hidden', borderRadius: 20, padding: '30px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24, background: 'var(--band-bg)', border: '1px solid var(--gold-line3)' }}>
            <div aria-hidden="true" className="aur" style={{ position: 'absolute', right: -120, top: -160, width: 420, height: 420, borderRadius: '50%', background: 'radial-gradient(circle, var(--glow5), transparent 62%)' }} />
            <div style={{ position: 'relative', maxWidth: 560 }}>
              <div style={EYEBROW}>{home.sellEyebrow}</div>
              <h2 style={H2}>{home.sellTitle1} <span className="goldtext">{home.sellTitle2}</span></h2>
              <p className="desc" style={{ margin: '8px 0 0', color: 'var(--muted)' }}>{home.sellText}</p>
            </div>
            <div style={{ position: 'relative', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <Link href="/sell" className="btn gold" style={{ ...GOLD_BTN, padding: '0 22px', height: 46 }}>{home.sellCta}</Link>
              <Link href={user?.sellerId ? '/studio' : '/sell'} className="btn" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontWeight: 600, fontSize: 13.5, borderRadius: 11, padding: '0 16px', height: 46, border: '1px solid var(--line)', whiteSpace: 'nowrap', color: 'var(--ink)', background: 'var(--glass-bg)' }}>{home.sellCta2}</Link>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="rv cv faqGrid" style={{ ...W, marginTop: 56, display: 'grid', gridTemplateColumns: '320px 1fr', gap: 32 }}>
          <div>
            <div style={EYEBROW}>{home.faqEyebrow}</div>
            <h2 style={H2}>{home.faqTitle}</h2>
            <p className="desc" style={{ margin: '10px 0 0', color: 'var(--muted)' }}>{home.faqHelp} <Link href="/rules" className="lnk">bidding rules</Link>.</p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {home.faqs.map((f, i) => (
              <details key={i} name="faq" className="glass faq" open={i === 0} style={{ borderRadius: 14, overflow: 'hidden' }}>
                <summary style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, padding: '13px 16px', color: 'var(--ink)', fontWeight: 600, fontSize: 14, cursor: 'pointer' }}>
                  {f.q}<span className="faqIcon" aria-hidden="true">+</span>
                </summary>
                <div className="faqA desc" style={{ padding: '0 16px 14px', color: 'var(--muted)', fontSize: 13 }}>{f.a}</div>
              </details>
            ))}
          </div>
        </section>
      </LiveProvider>
    </Shell>
  );
}
