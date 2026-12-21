import Link from 'next/link';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { Blobs } from '@/components/Blobs';
import { CardImage } from '@/components/CardImage';
import { ListingTile } from '@/components/shop/ListingTile';
import { cols } from '@/lib/db';
import { HeroLive, HeroNext } from '@/components/home/HeroLive';
import { RemindButton } from '@/components/RemindButton';
import { currentUser } from '@/lib/auth';
import { upcomingShows } from '@/lib/queries';
import { showWhen } from '@/lib/time';
import { usd } from '@/lib/money';
import { StartsIn } from '@/components/home/StartsIn';
import { SinglesPicker } from '@/components/home/SinglesPicker';

export const dynamic = 'force-dynamic';

const STEPS = [
  ['See the spot list', 'Box contents and every team are shown before the break starts.'],
  ['Bid on your team', 'One tap, or set a max bid. Late bids add time.'],
  ['Watch the rip', 'Every card for your team is opened live on camera.'],
  ['Get one box', 'Charged once after the show. All your hits ship together.'],
];
const FAQS = [
  ['When am I charged?', 'Once, after the show ends, for everything you won in it, plus one shipping fee. Your card is saved securely with Stripe.'],
  ['How do late bids work?', 'A bid in the last seconds adds a little time, so nobody wins by sniping. Every bid is decided in the order it arrives.'],
  ['How does shipping work?', 'All your wins from one show go in one box. You get a tracking link when it ships.'],
  ['Are giveaways really random?', 'Each draw is locked with a code before entries close. After the draw anyone can check the result on its fair-draw page.'],
  ['Who can bid?', 'Anyone 18 or older in the US with a verified email and a saved card.'],
];
const AV = ['#E8C766', '#34D8C8', '#B9A6FF', '#FFB8C8'];
const ICON = 'h-[18px] w-[18px] shrink-0 text-teal';

export default async function Home() {
  const c = await cols();
  const [shows, user, hot, sold, draw] = await Promise.all([
    upcomingShows(),
    currentUser(),
    c.listings.find({ status: 'active' }).sort({ priceCents: -1 }).limit(12).toArray(),
    c.items.find({ status: 'sold', finalCents: { $ne: null } }).sort({ createdAt: -1 }).limit(12).toArray(),
    c.giveaways.findOne({}, { sort: { createdAt: -1 } }),
  ]);
  const photos = hot.filter((l) => l.photos?.length).map((l) => l.photos[0]);
  const live = shows.find((s) => s.status === 'live');
  const next = live ?? shows[0];
  const reminders = new Set((user?.reminders ?? []).map(String));
  const ticker = sold.map((s) => ({ name: s.name, cents: s.finalCents ?? 0, who: s.leaderName ?? 'a bidder' }));
  // The spot board shows the live team break, or else the next one.
  const boardCard = shows.find((s) => s.status === 'live' && s.format === 'team') ?? shows.find((s) => s.format === 'team');
  const boardShow = boardCard ? await c.shows.findOne({ slug: boardCard.slug }) : null;
  const boardItems = boardShow ? await c.items.find({ showId: boardShow._id, spotKey: { $ne: null } }).toArray() : [];
  const bySpot = new Map(boardItems.map((i) => [i.spotKey, i]));
  const board = (boardShow?.spots ?? []).map((sp) => {
    const it = bySpot.get(sp.key);
    return { key: sp.key, name: sp.name, state: it?.status === 'sold' ? 'sold' : it?.status === 'live' ? 'now' : 'open', cents: it?.finalCents ?? it?.currentCents ?? null };
  });
  const soldSpots = board.filter((b) => b.state === 'sold').length;
  const thisWeek = shows.filter((s) => s.startsAt.getTime() < Date.now() + 7 * 864e5).length;
  const stats = [
    { v: String(live ? shows.filter((s) => s.status === 'live').length : thisWeek), l: live ? 'shows live right now' : 'shows in the next 7 days' },
    { v: String(boardShow?.spots.length ?? 30), l: 'named spots in a team break' },
    { v: '1', l: 'box for all your wins per show' },
    { v: '0', l: 'paid spins or mystery spots, ever' },
  ];

  return (
    <div className="relative min-h-screen overflow-x-clip">
      <Blobs />
      <div className="relative mx-auto flex max-w-[1280px] flex-col px-4 pt-3 sm:px-8">
        <SiteHeader />

        {/* hero */}
        <section className="flex flex-wrap items-center gap-10 pb-12 pt-12 sm:pt-16 lg:gap-12">
          <div className="flex min-w-0 flex-[1_1_440px] flex-col items-start">
            {live
              ? <Link href={`/live/${live.slug}`} className="glass rise flex max-w-full items-center gap-2 rounded-full py-1.5 pl-2 pr-3.5 text-[13px] font-semibold"><span className="display pulse-dot rounded-md bg-live px-2 py-0.5 text-[13px] tracking-[.08em] text-white">Live</span><span className="truncate">{live.title}</span></Link>
              : next && <Link href={`/show/${next.slug}`} className="glass rise rounded-full px-3.5 py-1.5 text-[13px] font-semibold">Next show · {showWhen(next.startsAt, next.status)}</Link>}
            <h1 className="mt-6 text-[clamp(58px,6.6vw,92px)] leading-[.95]">
              <span className="line"><span>Bid live.</span></span>
              <span className="line"><span className="goldtext" style={{ animation: 'lineUp 1s cubic-bezier(.23,1,.32,1) .15s both, gShift 6s ease-in-out infinite' }}>Win the card.</span></span>
            </h1>
            <p className="rise d3 mt-5 max-w-[520px] text-lg text-slate">Live card breaks, auctions and a singles store from the Neptune Breaks studio. Bid from your phone in one tap. Every bid is decided in the order it arrives.</p>
            <div className="rise d4 mt-7 flex flex-wrap gap-3">
              {next && (
                <Link href={live ? `/live/${live.slug}` : `/show/${next.slug}`} className="btn gold h-14 rounded-[14px] px-6 text-base font-bold">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="#0A1030" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" /></svg>
                  {live ? 'Join the live show' : 'See the next show'}
                </Link>
              )}
              <Link href="/shop" className="btn glass h-14 rounded-[14px] px-6 text-base">Shop singles</Link>
            </div>
            <div className="rise d4 mt-8 flex flex-wrap gap-x-6 gap-y-3 text-[13px] text-slate">
              <span className="flex items-center gap-2"><svg className={ICON} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z" /><path d="M8.5 12l2.5 2.5 4.5-5" /></svg>Secure checkout by Stripe</span>
              <span className="flex items-center gap-2"><svg className={ICON} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5h8v2" /></svg>One shipment per show</span>
              <span className="flex items-center gap-2"><svg className={ICON} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10" /></svg>Every spot named before you buy</span>
            </div>
          </div>
          <div className="rise d2 min-w-0 flex-[1_1_520px]">
            {live ? <HeroLive showId={live.id} slug={live.slug} title={live.title} photo={photos[0]} />
              : next ? <HeroNext href={`/show/${next.slug}`} cta="See the spots" title={next.title} when={showWhen(next.startsAt, next.status)} photo={photos[0]} />
              : <HeroNext href="/shop" cta="Shop singles" title="New shows are added every week" when="soon" photo={photos[0]} />}
          </div>
        </section>
      </div>

      {/* sold ticker */}
      {ticker.length >= 4 && (
        <div className="glass relative overflow-hidden border-x-0 py-3.5 [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]" aria-label="Recently sold">
          <div className="marq flex w-max text-[15px]">
            {[...ticker, ...ticker].map((t, i) => (
              <span key={i} className="inline-flex items-center gap-2.5 whitespace-nowrap px-6" aria-hidden={i >= ticker.length}>
                <span className="display tracking-[.1em] text-teal">Sold</span>
                <span className="font-semibold">{t.name}</span>
                <span className="display goldtext num text-xl">{usd(t.cents)}</span>
                <span className="text-slate">to {t.who}</span>
                <span className="ml-5 h-[5px] w-[5px] rounded-full bg-gold" />
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="relative mx-auto flex max-w-[1280px] flex-col gap-20 px-4 pt-16 sm:px-8">
        {/* stats */}
        <section className="rv -mb-6">
          <div className="glass edge grid grid-cols-2 overflow-hidden rounded-[22px] lg:grid-cols-4">
            {stats.map((s) => (
              <div key={s.l} className="border-ink/[.06] p-6 [&:not(:first-child)]:border-l">
                <div className="display goldtext num text-[clamp(40px,4vw,52px)]">{s.v}</div>
                <div className="mt-1.5 text-sm text-slate">{s.l}</div>
              </div>
            ))}
          </div>
        </section>

        {/* shows */}
        <section id="next" className="rv scroll-mt-28">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div><div className="eyebrow">{live ? 'On air now' : 'This week'}</div><h2 className="mt-1.5 text-[clamp(32px,3.4vw,42px)]">{live ? 'Live & up next' : 'Up next'}</h2></div>
          </div>
          {shows.length === 0 ? <p className="mt-4 text-slate">No shows scheduled yet. Check back soon.</p> : (
            <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {shows.slice(0, 4).map((s, i) => (
                <article key={s.id} className="glass edge lift-card flex flex-col gap-3 rounded-[18px] p-4">
                  <Link href={s.status === 'live' ? `/live/${s.slug}` : `/show/${s.slug}`} className="tilt relative flex h-[120px] items-end justify-center gap-2 overflow-hidden rounded-xl pb-2.5" style={{ background: 'var(--nb-stage)' }}>
                    {[photos[(i * 2) % Math.max(1, photos.length)], photos[(i * 2 + 1) % Math.max(1, photos.length)]].map((p, k) => (
                      <CardImage key={k} src={p} alt="" art={s.art} className="h-[80px] w-[57px] rounded-[5px]" rotate={k ? 7 : -7} />
                    ))}
                    <span className={`display absolute left-2 top-2 rounded-[7px] px-2 py-0.5 text-[13px] tracking-[.06em] ${s.status === 'live' ? 'pulse-dot bg-live text-white' : 'border border-gold/40 bg-card/80 text-violet'}`}>
                      {s.status === 'live' ? 'Live now' : <StartsIn at={s.startsAt.toISOString()} />}
                    </span>
                  </Link>
                  <div className="flex items-center justify-between gap-2">
                    <span className="display text-[15px] tracking-[.06em] text-teal">{showWhen(s.startsAt, s.status)}</span>
                    <span className="shrink-0 rounded-full border border-ink/15 px-2 py-0.5 text-xs text-slate">{s.format === 'team' ? (s.spotsLeft != null ? `Team break · ${s.spotsLeft} left` : 'Team break') : 'Singles auction'}</span>
                  </div>
                  <Link href={s.status === 'live' ? `/live/${s.slug}` : `/show/${s.slug}`} className="min-h-[2.6em] font-semibold leading-snug hover:underline">{s.title}</Link>
                  <div className="mt-auto flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2 text-[13px] text-slate">
                      <span className="grid h-[26px] w-[26px] shrink-0 place-items-center rounded-full text-[11px] font-bold text-[#0A1030]" style={{ background: AV[i % 4] }}>{s.sellerName.split(' ').map((w) => w[0]).join('').slice(0, 2)}</span>
                      <span className="truncate">{s.sellerName}</span>
                    </span>
                    <span className="w-[138px] shrink-0">
                      {s.status === 'live'
                        ? <Link href={`/live/${s.slug}`} className="btn gold h-10 w-full rounded-[12px] text-sm font-bold">Join now</Link>
                        : <RemindButton showId={s.id} on={reminders.has(s.id)} returnTo="/" />}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* spot board */}
        {boardCard && board.length > 0 && (
          <section className="rv glass edge flex flex-wrap items-center gap-8 rounded-[24px] p-6 sm:p-8">
            <div className="min-w-0 flex-[1_1_300px]">
              <div className="eyebrow">{boardCard.status === 'live' ? 'Live now' : showWhen(boardCard.startsAt, boardCard.status)} · {boardCard.title}</div>
              <h2 className="mt-1.5 text-[clamp(32px,3.4vw,42px)]">The spot board</h2>
              <p className="mt-3 max-w-[380px] text-slate">Every team is named before the break. Gold spots are sold, the glowing one is on the block right now.</p>
              <div className="mt-4 flex flex-wrap gap-4 text-[13px] text-slate">
                <span className="flex items-center gap-2"><span className="gold h-3.5 w-3.5 rounded" />Sold</span>
                <span className="flex items-center gap-2"><span className="h-3.5 w-3.5 rounded border-2 border-teal" />On the block</span>
                <span className="flex items-center gap-2"><span className="h-3.5 w-3.5 rounded bg-ink/10" />Open</span>
              </div>
              <div className="mt-5 flex items-baseline gap-2.5"><span className="display goldtext num text-[44px]">{soldSpots}</span><span className="text-slate">of {board.length} spots sold</span></div>
              <Link href={boardCard.status === 'live' ? `/live/${boardCard.slug}` : `/show/${boardCard.slug}`} className="btn gold mt-5 h-12 rounded-[14px] px-5 font-bold">{boardCard.status === 'live' ? 'Bid on a spot' : 'See all spots'}</Link>
            </div>
            <ul className="grid min-w-0 flex-[1.4_1_520px] grid-cols-4 gap-2 sm:grid-cols-6" aria-label="Team spots">
              {board.map((b) => (
                <li key={b.key} title={b.name}
                  className={`flex h-[58px] flex-col items-center justify-center rounded-[10px] text-center ${b.state === 'sold' ? 'gold' : b.state === 'now' ? 'pulse-dot border-2 border-teal bg-teal/10 text-teal' : 'bg-ink/[.06] text-slate'}`}>
                  <span className="display text-base tracking-[.04em]">{b.key}</span>
                  <span className="text-[11px] font-semibold">{b.state === 'sold' ? (b.cents != null ? usd(b.cents) : 'sold') : b.state === 'now' ? 'on the block' : 'open'}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* singles */}
        {hot.length > 0 && (
          <section className="rv">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div><div className="eyebrow">The store</div><h2 className="mt-1.5 text-[clamp(32px,3.4vw,42px)]">Fresh singles</h2></div>
              <SinglesPicker items={hot.map((l) => ({ id: String(l._id), slug: l.slug, title: l.title, grade: l.grade, priceCents: l.priceCents, art: l.art, status: l.status, photos: l.photos, sport: l.sport }))} />
            </div>
            <Link href="/shop" className="mt-5 inline-block font-semibold text-violet hover:underline">Shop all singles →</Link>
          </section>
        )}

        {/* how it works */}
        <section className="rv" aria-labelledby="how">
          <div className="text-center"><div className="eyebrow">How a team break works</div><h2 id="how" className="mt-1.5 text-[clamp(32px,3.4vw,42px)]">Four steps to your door</h2></div>
          <ol className="relative mt-9 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <li aria-hidden className="absolute left-[12%] right-[12%] top-[34px] hidden h-0.5 bg-[linear-gradient(90deg,var(--nb-teal),var(--nb-gold))] opacity-60 lg:block" />
            {STEPS.map(([t, d], i) => (
              <li key={t} className="relative flex flex-col items-center gap-3 text-center">
                <span className={`display grid h-[68px] w-[68px] place-items-center rounded-full text-[26px] ${i < 3 ? 'gold' : 'glass text-ink'}`}>0{i + 1}</span>
                <span className="text-[17px] font-bold">{t}</span>
                <span className="max-w-[240px] text-sm text-slate">{d}</span>
              </li>
            ))}
          </ol>
        </section>

        {/* fair */}
        <section className="rv">
          <div className="eyebrow">Fair by design</div>
          <h2 className="mt-1.5 text-[clamp(32px,3.4vw,42px)]">Nothing hidden. Nothing random you pay for.</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <div className="glass edge lift-card flex flex-col gap-3 rounded-[20px] p-6">
              <div className="text-lg font-bold">Provably fair giveaways</div>
              <p className="text-sm text-slate">Every draw is locked with a code before entries close. Anyone can check it after.</p>
              {draw && <div className="truncate rounded-xl border border-teal/30 bg-ground/60 px-3.5 py-3 font-mono text-[13px] tracking-wide text-teal" title="Locked code of the latest draw">{draw.commitment}</div>}
              <Link href={draw ? `/fair/${draw._id}` : '/rules#fair'} className="mt-auto text-sm font-semibold text-violet hover:underline">Check a draw →</Link>
            </div>
            <div className="glass edge lift-card flex flex-col gap-3 rounded-[20px] p-6">
              <div className="text-lg font-bold">No paid spins, ever</div>
              <p className="text-sm text-slate">No mystery spots and no wheels you pay to turn. You always know what you are bidding on.</p>
              <div className="grid h-24 place-items-center"><svg width="72" height="72" viewBox="0 0 24 24" fill="none" strokeWidth="1.4" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke="var(--nb-gold)" /><path d="M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4" stroke="var(--nb-gold)" opacity=".35" /><path d="M4 20L20 4" stroke="var(--nb-live)" strokeWidth="2" /></svg></div>
            </div>
            <div className="glass edge lift-card flex flex-col gap-3 rounded-[20px] p-6">
              <div className="text-lg font-bold">One charge, after the show</div>
              <p className="text-sm text-slate">Win as many spots as you like. Your saved card is charged once, with one shipping fee.</p>
              <Link href="/rules#charges" className="mt-auto text-sm font-semibold text-violet hover:underline">When am I charged? →</Link>
            </div>
          </div>
        </section>

        {/* sell */}
        <section id="sell" className="rv relative flex flex-wrap items-center justify-between gap-8 overflow-hidden rounded-[24px] border border-gold/40 p-8 sm:p-10" style={{ background: 'var(--nb-stage)' }}>
          <div aria-hidden className="blob" style={{ width: 420, height: 420, right: -120, top: -160, background: 'var(--nb-glow2)' }} />
          <div className="relative max-w-[560px]">
            <div className="eyebrow">Partner sellers</div>
            <h2 className="mt-1.5 text-[clamp(36px,4vw,48px)]">Stream your breaks <span className="goldtext">on Neptune</span></h2>
            <p className="mt-3 text-slate">Your own show page, your own followers, labels from your dashboard and payouts after delivery.</p>
          </div>
          <Link href="/sell" className="btn gold relative h-14 rounded-[14px] px-6 text-base font-bold">Apply to sell</Link>
        </section>

        {/* faq */}
        <section className="rv flex flex-wrap gap-8">
          <div className="flex-[1_1_300px]">
            <div className="eyebrow">Questions</div>
            <h2 className="mt-1.5 text-[clamp(32px,3.4vw,42px)]">Good to know</h2>
            <p className="mt-3 max-w-[360px] text-slate">Still stuck? Ask in the live chat, or read the full <Link href="/rules" className="font-semibold text-violet hover:underline">bidding rules</Link>.</p>
          </div>
          <div className="flex flex-[2_1_520px] flex-col gap-2.5">
            {FAQS.map(([q, a]) => (
              <details key={q} className="qa glass overflow-hidden rounded-2xl">
                <summary className="flex min-h-14 items-center justify-between gap-3 px-5 py-4 font-semibold">{q}<span className="pm grid h-7 w-7 shrink-0 place-items-center rounded-full border border-ink/15 text-lg leading-none text-violet">+</span></summary>
                <div className="px-5 pb-5 leading-relaxed text-slate">{a}</div>
              </details>
            ))}
          </div>
        </section>

        {!user && (
          <section className="rv glass edge relative flex flex-wrap items-center justify-between gap-5 overflow-hidden rounded-[24px] p-8 sm:p-9">
            <div aria-hidden className="blob" style={{ width: 420, height: 420, left: -100, bottom: -220, background: 'var(--nb-glow3)' }} />
            <div className="relative"><h2 className="text-[clamp(30px,3.2vw,40px)]">Never miss a <span className="goldtext">break</span></h2><p className="mt-2 text-slate">Join free and we will remind you before the shows you pick.</p></div>
            <Link href="/join" className="btn gold relative h-14 rounded-[14px] px-6 text-base font-bold">Join free</Link>
          </section>
        )}

        <SiteFooter />
      </div>
    </div>
  );
}
