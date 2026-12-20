'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useShow } from '@/lib/useShow';
import { usd } from '@/lib/money';
import { clock } from '@/lib/clock';

const STARS = Array.from({ length: 22 }, (_, i) => ({ left: `${(i * 29) % 100}%`, top: `${(i * 41) % 100}%`, delay: `-${(i * 0.4).toFixed(1)}s` }));
const DOT = ['#F3D98B', '#9EF0E4', '#C9B8FF', '#FFB8C8'];

/** The stage frame used in the home hero: stars, a spotlight and a floating card. */
function Stage({ photo, children }: { photo?: string; children: React.ReactNode }) {
  return (
    <div className="stage edge relative aspect-[4/5] overflow-hidden rounded-[24px] border border-ink/10 shadow-[0_40px_90px_-40px_rgba(20,16,70,.55)] sm:aspect-[16/11]">
      {STARS.map((s, i) => <span key={i} className="star" style={{ left: s.left, top: s.top, animationDelay: s.delay }} />)}
      <div aria-hidden className="absolute left-1/2 top-[-10%] h-[120%] w-[340px] -translate-x-1/2 [clip-path:polygon(40%_0,60%_0,100%_100%,0_100%)]" style={{ background: 'linear-gradient(180deg,var(--nb-glow3),transparent 70%)' }} />
      {photo && (
        <div className="float absolute left-1/2 top-[44%] w-[34%] max-w-[170px] -translate-x-1/2 -translate-y-1/2 rounded-xl p-1.5 shadow-[0_24px_60px_rgba(0,0,0,.45),0_0_60px_rgba(158,240,228,.35)]"
          style={{ background: 'linear-gradient(150deg,#C9D6FF,#7C8CF0 30%,#F2C6FF 55%,#9EF0E4 80%,#E6ECFF)' }}>
          <div className="relative overflow-hidden rounded-[7px]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo} alt="" className="block aspect-[5/7] w-full object-cover" />
            <span aria-hidden className="absolute inset-0 [animation:sheen_5s_cubic-bezier(.4,0,.2,1)_infinite] bg-[linear-gradient(110deg,transparent_30%,rgba(255,255,255,.6)_48%,transparent_62%)]" />
          </div>
        </div>
      )}
      {children}
    </div>
  );
}

/** Live price, timer and recent wins for the show on air. Bidding happens in the live room. */
export function HeroLive({ showId, slug, title, photo }: { showId: string; slug: string; title: string; photo?: string }) {
  const { snap, now, viewers } = useShow(showId);
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 500); return () => clearInterval(t); }, []);
  const item = snap?.item?.status === 'live' ? snap.item : null;
  const secs = item ? Math.max(0, Math.ceil((item.endsAt - now()) / 1000)) : 0;
  const pct = item ? Math.min(1, secs / 30) : 0;
  const feed = (snap?.sold ?? []).slice(0, 3);
  return (
    <Stage photo={photo}>
      <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="display pulse-dot rounded-md bg-live px-2.5 py-0.5 text-sm tracking-[.08em] text-white">Live</span>
          <span className="glass num flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[13px]">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" /><circle cx="12" cy="12" r="3" /></svg>
            {viewers} watching
          </span>
        </div>
        <span className="glass hidden max-w-[45%] truncate rounded-lg px-2.5 py-1 text-[13px] sm:block">{title}</span>
      </div>
      {feed.length > 0 && (
        <div className="absolute left-4 top-16 hidden w-[210px] flex-col gap-2 sm:flex" aria-label="Recent wins">
          {feed.map((f, i) => (
            <div key={`${f.name}-${i}`} className="glass pop flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs" style={{ opacity: 1 - i * 0.2 }}>
              <span className="grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full text-[10px] font-bold text-[#0A1030]" style={{ background: DOT[i % 4] }}>{(f.buyer ?? '?')[0]?.toUpperCase()}</span>
              <span className="truncate"><b>{f.buyer ?? 'Someone'}</b> won <span className="font-bold text-violet">{usd(f.cents ?? 0)}</span></span>
            </div>
          ))}
        </div>
      )}
      <div className="glass absolute inset-x-3 bottom-3 flex flex-wrap items-center gap-3 rounded-2xl p-3 sm:inset-x-4 sm:bottom-4 sm:gap-4 sm:px-4">
        <div className="min-w-0 flex-[1_1_160px]">
          <div className="text-[11px] uppercase tracking-[.08em] text-slate">{item ? 'Now selling' : 'Up next'}</div>
          <div className="truncate font-semibold">{item ? item.name : 'Next lot starts soon'}</div>
        </div>
        {item && (
          <div className="text-right">
            <div className="text-xs text-slate">{item.leaderName ? `Current bid · ${item.leaderName}` : 'Opening bid'}</div>
            <div key={item.currentCents ?? 'x'} className="display goldtext num roll text-[32px]">{usd(item.currentCents ?? item.minNextCents ?? 0)}</div>
          </div>
        )}
        {item && (
          <div className="relative h-[54px] w-[54px]" role="timer" aria-label={`${secs} seconds left`}>
            <svg viewBox="0 0 60 60" width="54" height="54" aria-hidden="true" className="-rotate-90"><circle cx="30" cy="30" r="26" fill="none" stroke="currentColor" strokeOpacity=".18" strokeWidth="4" className="text-teal" /><circle cx="30" cy="30" r="26" fill="none" stroke={secs <= 5 ? 'var(--nb-warn)' : 'var(--nb-teal)'} strokeWidth="4" strokeLinecap="round" strokeDasharray="163" strokeDashoffset={163 * (1 - pct)} style={{ transition: 'stroke-dashoffset .5s linear' }} /></svg>
            <span className={`display num absolute inset-0 grid place-items-center text-[17px] ${secs <= 5 ? 'text-warn' : 'text-teal'}`}>{clock(secs)}</span>
          </div>
        )}
        <Link href={`/live/${slug}`} className="btn gold h-12 w-full rounded-xl px-5 font-bold sm:w-auto">{item ? `Bid ${usd(item.minNextCents ?? 0)}` : 'Join the show'}</Link>
      </div>
    </Stage>
  );
}

/** Hero stage when nothing is live: the next show and its start time. */
export function HeroNext({ href, cta, title, when, photo }: { href: string; cta: string; title: string; when: string; photo?: string }) {
  return (
    <Stage photo={photo}>
      <div className="absolute left-4 top-4"><span className="glass display rounded-lg px-2.5 py-1 text-sm tracking-[.08em] text-violet">Next show · {when}</span></div>
      <div className="glass absolute inset-x-3 bottom-3 flex flex-wrap items-center gap-3 rounded-2xl p-3 sm:inset-x-4 sm:bottom-4 sm:px-4">
        <div className="min-w-0 flex-[1_1_180px]"><div className="text-[11px] uppercase tracking-[.08em] text-slate">Up next</div><div className="truncate font-semibold">{title}</div></div>
        <Link href={href} className="btn gold h-12 w-full rounded-xl px-5 font-bold sm:w-auto">{cta}</Link>
      </div>
    </Stage>
  );
}
