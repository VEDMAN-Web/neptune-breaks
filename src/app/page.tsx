import Link from 'next/link';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { Blobs } from '@/components/Blobs';
import { CardImage } from '@/components/CardImage';
import { ListingTile } from '@/components/shop/ListingTile';
import { cols } from '@/lib/db';
import { HeroLive } from '@/components/home/HeroLive';
import { RemindButton } from '@/components/RemindButton';
import { currentUser } from '@/lib/auth';
import { upcomingShows } from '@/lib/queries';
import { showWhen } from '@/lib/time';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const c = await cols();
  const [shows, user, hot] = await Promise.all([upcomingShows(), currentUser(), c.listings.find({ status: 'active' }).sort({ priceCents: -1 }).limit(10).toArray()]);
  const fan = hot.filter((l) => l.photos?.length).slice(0, 3);
  const live = shows.find((s) => s.status === 'live');
  const next = live ?? shows[0];
  const reminders = new Set((user?.reminders ?? []).map(String));

  return (
    <div className="relative min-h-screen overflow-hidden">
      <Blobs />
      <div className="relative mx-auto flex max-w-[1280px] flex-col gap-16 px-4 pt-4 sm:px-8">
        <SiteHeader />

        {/* hero */}
        <section className="relative -mt-8 flex flex-wrap items-center overflow-hidden rounded-[36px] border border-white/90 shadow-[0_40px_90px_-50px_rgba(76,60,170,.55)]"
          style={{ background: 'radial-gradient(ellipse at 70% 40%,#fff 0%,#F1ECFF 32%,#DCD1FF 70%,#CFC2FF 100%)' }}>
          <div aria-hidden className="absolute -bottom-40 left-[34%] h-[520px] w-[520px] rounded-full bg-[#FFD7C2] blur-[80px]" />
          <div className="rise relative flex min-w-0 flex-[1_1_420px] flex-col items-start gap-5 p-7 sm:p-14">
            {live
              ? <Link href={`/live/${live.slug}`} className="glass flex items-center gap-2.5 rounded-full py-1.5 pl-1.5 pr-4 text-sm font-semibold"><span className="pulse-dot rounded-full bg-live px-2.5 py-0.5 text-xs font-bold tracking-wider text-white">LIVE</span>{live.title}</Link>
              : next && <Link href={`/show/${next.slug}`} className="glass rounded-full px-4 py-1.5 text-sm font-semibold">Next show · {showWhen(next.startsAt, next.status)}</Link>}
            <h1 className="text-[clamp(48px,5.8vw,84px)] font-bold leading-[.98] tracking-[-0.045em]">
              Bid live.<br /><span className="whitespace-nowrap bg-gradient-to-r from-violet via-[#C04BD8] to-[#F08A4B] bg-clip-text text-transparent">Win the card.</span>
            </h1>
            <p className="max-w-[380px] text-[19px] text-slate">Live card breaks. One tap to bid. Every win ships in one box.</p>
            <div className="flex flex-wrap gap-3">
              {next && <Link href={live ? `/live/${live.slug}` : `/show/${next.slug}`} className="btn gold h-[58px] rounded-[18px] px-7 text-[17px] font-bold">{live ? 'Watch live →' : 'See the next show →'}</Link>}
              {!user && <Link href="/join" className="btn glass h-[58px] rounded-[18px] px-6 text-[17px]">Join free</Link>}
            </div>
          </div>
          <div className="relative h-[520px] min-w-0 flex-[1.2_1_460px]">
            <div aria-hidden className="absolute left-1/2 top-[40%]">
              {fan[1] && <CardImage src={fan[1].photos[0]} alt="" className="float absolute max-w-none -left-[230px] -top-[120px] h-[250px] w-[180px] -rotate-[13deg]" priority />}
              {fan[2] && <CardImage src={fan[2].photos[0]} alt="" className="float absolute max-w-none left-[50px] -top-[120px] h-[250px] w-[180px] rotate-[13deg] [animation-delay:-2s]" priority />}
              {fan[0] && <CardImage src={fan[0].photos[0]} alt="" className="float absolute max-w-none -left-[110px] -top-[160px] h-[300px] w-[214px] [animation-delay:-1s]" priority />}
            </div>
            {live && <HeroLive showId={live.id} slug={live.slug} />}
          </div>
        </section>

        {/* shows */}
        <section id="next" className="flex flex-col gap-4">
          <div className="flex items-end justify-between"><h2 className="text-4xl font-bold tracking-tight">Live &amp; up next</h2></div>
          {shows.length === 0 ? <p className="text-slate">No shows scheduled yet. Check back soon.</p> : (
            <div className="rail -mx-2 flex gap-4 overflow-x-auto px-2 pb-5 pt-2 lg:grid lg:grid-cols-4 lg:overflow-visible">
              {shows.map((s, i) => (
                <article key={s.id} className="lift flex w-[280px] shrink-0 flex-col gap-2.5 lg:w-auto">
                  <Link href={s.status === 'live' ? `/live/${s.slug}` : `/show/${s.slug}`} className="relative block h-[340px] overflow-hidden rounded-[26px] shadow-[0_24px_50px_-30px_rgba(76,60,170,.5)]"
                    style={{ background: ['linear-gradient(160deg,#EDE7FF,#D9CCFF)', 'linear-gradient(160deg,#FFF1E8,#FFD9C4)', 'linear-gradient(160deg,#E9FBF5,#C8F1E6)', 'linear-gradient(160deg,#FFEFF6,#FFD3E6)'][i % 4] }}>
                    {s.cover
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={s.cover} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
                      : <CardImage alt="" art={s.art} className="absolute left-1/2 top-[44%] h-[166px] w-[118px] -translate-x-1/2 -translate-y-1/2" rotate={i % 2 ? 5 : -5} />}
                    <span className={`absolute left-3.5 top-3.5 rounded-full px-2.5 py-1 text-xs font-bold tracking-wide ${s.status === 'live' ? 'bg-live text-white' : 'bg-white/90'}`}>{showWhen(s.startsAt, s.status)}</span>
                    <span className="absolute inset-x-3 bottom-3 flex flex-col rounded-2xl bg-white/90 px-3 py-2.5">
                      <span className="truncate text-[15px] font-semibold">{s.title}</span>
                      <span className="text-[13px] text-slate">{s.sellerName}{s.spotsLeft != null ? ` · ${s.spotsLeft} spots left` : ''}</span>
                    </span>
                  </Link>
                  {s.status === 'live'
                    ? <Link href={`/live/${s.slug}`} className="btn btn-dark h-11 rounded-[14px] text-sm">Join now</Link>
                    : <RemindButton showId={s.id} on={reminders.has(s.id)} returnTo="/" />}
                </article>
              ))}
            </div>
          )}
        </section>

        {hot.length > 0 && (
          <section className="flex flex-col gap-4">
            <div className="flex items-end justify-between"><h2 className="text-4xl font-bold tracking-tight">Hot right now</h2><Link href="/shop" className="font-semibold text-violet">Shop all →</Link></div>
            <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-5">{hot.slice(0, 10).map((l) => <ListingTile key={String(l._id)} l={l} />)}</div>
          </section>
        )}

        {/* how it works */}
        <section aria-label="How it works" className="grid gap-4 sm:grid-cols-3">
          {[['1', 'Pick a team', 'See every spot first', '#5B45F0', '/img/site/box-aurora.webp'], ['2', 'Bid live', 'Late bids add time', '#C2410C', '/img/site/studio.webp'], ['3', 'Get the box', 'All wins ship together', '#0A7D70', fan[0]?.photos[2] ?? '/img/site/box-nova.webp']].map(([n, t, sub, ink, img]) => (
            <div key={n} className="glass overflow-hidden rounded-[28px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img} alt="" loading="lazy" className={`h-44 w-full ${n === '2' ? 'object-cover' : 'object-contain p-3'} bg-gradient-to-br from-[#F1ECFF] to-white`} />
              <div className="flex items-center gap-4 p-6">
                <span className="num text-[52px] font-bold leading-none" style={{ color: ink }}>{n}</span>
                <span className="flex flex-col"><span className="text-[22px] font-bold">{t}</span><span className="text-sm text-slate">{sub}</span></span>
              </div>
            </div>
          ))}
        </section>

        <section aria-label="Why Neptune" className="glass grid gap-3 rounded-[24px] px-6 py-4 sm:grid-cols-2 lg:grid-cols-4">
          {['Cards saved by Stripe', 'One box per show', 'Provably fair giveaways', 'No paid spins, ever'].map((t) => (
            <div key={t} className="flex items-center gap-3 font-semibold"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#DDF6EF] text-teal-ink">✓</span>{t}</div>
          ))}
        </section>

        <section className="relative flex flex-wrap items-center justify-between gap-5 overflow-hidden rounded-[32px] p-8 text-white sm:p-12" style={{ background: 'linear-gradient(120deg,#5B45F0 0%,#8A5BF0 45%,#F08A4B 100%)' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/site/studio-2.webp" alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-25 mix-blend-luminosity" />
          <h2 className="relative text-[clamp(28px,3.6vw,44px)] font-bold tracking-tight">Run your breaks on Neptune.</h2>
          <Link href="/sell" className="btn relative h-14 rounded-[18px] bg-white px-6 text-[17px] font-bold text-violet-ink">Apply to sell →</Link>
        </section>

        <SiteFooter />
      </div>
    </div>
  );
}
