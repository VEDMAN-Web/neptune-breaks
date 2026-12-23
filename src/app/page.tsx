import Link from 'next/link';
import type { Metadata } from 'next';
import { cols } from '@/lib/db';
import { upcomingShows } from '@/lib/queries';
import { getContent } from '@/lib/content';
import { pageMeta, JsonLd, orgLd, siteLd, faqLd, eventLd } from '@/lib/seo';
import { Shell } from '@/components/v3/Shell';
import { Icon } from '@/components/v3/Icon';
import { Carousel } from '@/components/v3/Carousel';
import { Countdown } from '@/components/v3/Countdown';
import { startsIn } from '@/components/v3/countdownText';
import { LiveProvider, type LiveState } from '@/components/v3/live/LiveContext';
import { HeroDemo, StatsDemo, BoardDemo } from '@/components/v3/home/Demo';
import { DemoRemind } from '@/components/v3/home/DemoRemind';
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
const STEP_ICONS = [
  <path key="0" d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />,
  <path key="1" d="M13 2L4 14h7l-1 8 9-12h-7z" />,
  <path key="2" d="M7 4.5v15l13-7.5z" fill="currentColor" />,
  <><path key="3a" d="M21 8l-9-5-9 5 9 5 9-5z" /><path key="3b" d="M3 8v8l9 5 9-5V8" /><path key="3c" d="M12 13v8" /></>,
];
const TRUST_ICONS = ['shield', 'box', 'list'];

export default async function Home() {
  const c = await cols();
  const [home, site, demo, shows, listings, draw] = await Promise.all([
    getContent('home'), getContent('site'), getContent('homeDemo'), upcomingShows(12),
    c.listings.find({ status: 'active' }).project<{ _id: unknown; slug: string; title: string }>({ slug: 1, title: 1 }).toArray(),
    c.giveaways.findOne({}, { sort: { createdAt: -1 } }, ),
  ]);
  const now = Date.now();
  // The home page is a showcase: example data animated as in the approved design. Buttons lead to the real pages.
  const live = shows.find((s) => s.status === 'live') ?? null;
  const next = live ?? shows[0] ?? null;
  const liveHref = live ? `/live/${live.slug}` : next ? `/show/${next.slug}` : '/breaks';
  const img = (i: number) => demo.images[i % Math.max(1, demo.images.length)];
  const realShow = (title: string) => { const x = shows.find((y) => y.title.toLowerCase() === title.toLowerCase()); return x ? (x.status === 'live' ? `/live/${x.slug}` : `/show/${x.slug}`) : '/breaks'; };
  const findListing = (title: string) => listings.find((l) => l.title.toLowerCase() === title.toLowerCase()) ?? listings.find((l) => title.toLowerCase().includes(l.title.toLowerCase().split(' ').slice(0, 4).join(' ')));
  const singles: SingleCard[] = demo.singles.map((x) => { const l = findListing(x.title); return { id: l ? String(l._id) : null, slug: l?.slug ?? null, title: x.title, sport: x.sport, grade: x.grade, price: x.price, img: img(x.img), art: '' }; });
  const sports = home.singlesSports.filter((sp) => sp === 'All' || demo.singles.some((x) => x.sport === sp));
  const initial: LiveState = { showId: null, slug: null, live: false, viewers: 0, skew: 0, item: null, bids: [], sold: {} };
  const hosts = (h: string) => h.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();

  return (
    <Shell active="Live" page="home">
      <JsonLd data={[orgLd(site), siteLd(site), faqLd(home.faqs), ...shows.slice(0, 6).map((s) => eventLd(s, site))]} />
      <LiveProvider initial={initial}>
        {/* Hero */}
        <section className="heroGrid" style={{ ...W, paddingTop: 52, paddingBottom: 44, display: 'grid', gridTemplateColumns: '1fr 1.08fr', gap: 44, alignItems: 'center' }}>
          <div>
            <Link href={liveHref} className="up glass" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '4px 12px 4px 4px', borderRadius: 99, fontSize: 12, fontWeight: 600, maxWidth: '100%' }}>
              <span className="bc ring" style={{ background: 'var(--live)', color: '#fff', fontSize: 12, letterSpacing: '.08em', padding: '1px 8px', borderRadius: 99, flex: 'none' }}>{home.liveBadge}</span>
              <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{demo.liveBanner}</span>
              <span style={{ color: 'var(--muted)', flex: 'none' }}><Icon name="right" size={13} /></span>
            </Link>
            <h1 className="bc heroH1" style={{ margin: '18px 0 0', fontSize: 'clamp(50px,5.4vw,74px)', lineHeight: 0.94 }}>
              <span className="line"><span>{home.heroLine1}</span></span>
              <span className="line"><span className="goldtext shim" data-t={home.heroLine2} style={{ animationDelay: '.12s' }}>{home.heroLine2}</span></span>
            </h1>
            <p className="up d3" style={{ margin: '16px 0 0', maxWidth: 480, fontSize: 15, color: 'var(--muted)', hyphens: 'manual', WebkitHyphens: 'manual' }}>{home.heroText}</p>
            <div className="up d4 heroBtns" style={{ marginTop: 22, maxWidth: 480, display: 'grid', gridTemplateColumns: '1.55fr 1fr', gap: 10 }}>
              <Link href={liveHref} className="btn cta2" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, fontWeight: 700, fontSize: 15, borderRadius: 999, padding: '0 8px', height: 54, whiteSpace: 'nowrap', color: '#1A1405' }}>
                <span className="ctaLive" aria-hidden="true"><span className="dot ring" /></span>
                <span style={{ letterSpacing: '.01em' }}>{home.heroCta}</span>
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
          <HeroDemo images={demo.images} title={demo.stageTitle} teams={demo.teams} bidders={demo.bidders} href={liveHref} />
        </section>

        {/* Sold ticker */}
        {demo.ticker.length > 0 && (
          <div data-loop className="glass" style={{ borderLeft: 0, borderRight: 0, borderRadius: 0, overflow: 'hidden', padding: '11px 0', WebkitMaskImage: 'linear-gradient(90deg,transparent,#000 6%,#000 94%,transparent)', maskImage: 'linear-gradient(90deg,transparent,#000 6%,#000 94%,transparent)' }} aria-label="Recently sold">
            <div className="marq" style={{ display: 'flex', width: 'max-content', fontSize: 13 }}>
              {demo.ticker.concat(demo.ticker).map((t, i) => (
                <span key={i} aria-hidden={i >= demo.ticker.length || undefined} style={{ display: 'inline-flex', alignItems: 'center', gap: 9, padding: '0 22px', whiteSpace: 'nowrap' }}>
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
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Link href="/breaks" className="lnk" style={{ fontSize: 13 }}>{home.nextLink}</Link></div>
          </div>
          <div style={{ marginTop: 18 }}>
            <Carousel label="Shows">
              {demo.shows.map((x, i) => {
                const isLive = x.startsInSec < 0;
                const href = realShow(x.title);
                return (
                  <article key={x.title} className="glass edge card" style={{ flex: '0 0 279px', borderRadius: 16, padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <Link href={href} aria-label={x.title} style={{ position: 'relative', display: 'block', height: 172, borderRadius: 11, overflow: 'hidden', background: 'var(--thumb-bg)' }}>
                      {(x.cards ?? [i * 2, i * 2 + 1, i * 2 + 2]).slice(0, 3).map((n, k) => (
                        <span key={k} style={{ position: 'absolute', left: '50%', top: 40, width: 100, marginLeft: -50, zIndex: k === 1 ? 2 : 1, transform: ['translate(-68px,8px) rotate(-10deg)', 'none', 'translate(68px,8px) rotate(10deg)'][k] }}>
                          <Image className="tilt" src={img(n)} alt="" width={100} height={140} sizes="180px" quality={88} loading="lazy" style={{ display: 'block', width: '100%', height: 'auto', aspectRatio: '5/7', objectFit: 'cover', borderRadius: 7, boxShadow: 'var(--thumb-shadow)' }} />
                        </span>
                      ))}
                      <span className="bc" style={{ position: 'absolute', zIndex: 3, left: 8, top: 8, fontSize: 12, letterSpacing: '.06em', padding: '1px 7px', borderRadius: 6, ...(isLive ? { background: 'var(--live)', color: '#fff' } : { background: 'var(--chip-bg)', color: 'var(--gold-ink)', border: '1px solid var(--gold-line3)' }) }}>
                        {isLive ? 'Live now' : <Countdown at={now + x.startsInSec * 1000} initial={startsIn(now + x.startsInSec * 1000, now)} />}
                      </span>
                    </Link>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <span className="bc" style={{ color: 'var(--teal)', fontSize: 14, letterSpacing: '.05em' }}>{x.when}</span>
                      <span style={{ fontSize: 11, color: 'var(--muted)', border: '1px solid var(--line)', padding: '1px 8px', borderRadius: 99, whiteSpace: 'nowrap' }}>{x.kind}</span>
                    </div>
                    <Link href={href} style={{ fontWeight: 600, fontSize: 14, lineHeight: 1.3, minHeight: 36 }}>{x.title}</Link>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginTop: 'auto' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, color: 'var(--muted)', minWidth: 0 }}>
                        <span style={{ width: 24, height: 24, borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: 10, fontWeight: 700, color: '#0A1030', background: AV[i % AV.length], flex: 'none' }}>{hosts(x.host)}</span>
                        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{x.host}</span>
                      </span>
                      {isLive
                        ? <Link href={href} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600, padding: '0 10px', height: 32, borderRadius: 9, whiteSpace: 'nowrap', background: 'linear-gradient(135deg,#FFF1B8,#E8C766 40%,#B8912F)', color: '#0A1030' }}><Icon name="bell" size={13} />Join now</Link>
                        : <DemoRemind on={i === 1} />}
                    </div>
                  </article>
                );
              })}
            </Carousel>
          </div>
        </section>

        {/* Stats strip */}
        <section style={{ ...W, marginTop: 44 }}>
          <StatsDemo watching={demo.watching} items={home.stats} />
        </section>

        {/* Spot board */}
        <section id="spots" className="rv" style={{ ...W, marginTop: 56 }}>
          <BoardDemo label={demo.boardLabel} title={home.boardTitle} text={home.boardText} cta={home.boardCta} href={liveHref} />
        </section>

        {/* Fresh singles */}
        {singles.length > 0 && (
          <section className="rv cv" style={{ ...W, marginTop: 56 }}>
            <Singles cards={singles} sports={sports} eyebrow={home.singlesEyebrow} title={home.singlesTitle} linkLabel={home.singlesLink} total={demo.singlesTotal} />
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
                <span className={`hw hw${i % 4}`}><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{STEP_ICONS[i % 4]}</svg><svg className="hwOn" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{STEP_ICONS[i % 4]}</svg></span>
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
              <HashType code={demo.lockCode} />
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
              <Link href="/sell" className="btn" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontWeight: 600, fontSize: 13.5, borderRadius: 11, padding: '0 16px', height: 46, border: '1px solid var(--line)', whiteSpace: 'nowrap', color: 'var(--ink)', background: 'var(--glass-bg)' }}>{home.sellCta2}</Link>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="rv cv faqGrid" style={{ ...W, marginTop: 56, display: 'grid', gridTemplateColumns: '320px 1fr', gap: 32 }}>
          <div>
            <div style={EYEBROW}>{home.faqEyebrow}</div>
            <h2 style={H2}>{home.faqTitle}</h2>
            <p className="desc" style={{ margin: '10px 0 0', color: 'var(--muted)' }}>{home.faqHelp} <Link href="/rules" className="lnk">bidding rules</Link>.</p>
            <p style={{ margin: '12px 0 0' }}><Link href="/how-card-breaks-work" className="lnk" style={{ fontSize: 13 }}>How card breaks work →</Link></p>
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
