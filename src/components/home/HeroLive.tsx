'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useShow } from '@/lib/useShow';
import { usd } from '@/lib/money';
import { clock } from '@/lib/clock';

/** The live price box in the home hero. Bidding happens in the live room. */
export function HeroLive({ showId, slug }: { showId: string; slug: string }) {
  const { snap, now } = useShow(showId);
  const [, tick] = useState(0);
  useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 500); return () => clearInterval(t); }, []);
  const item = snap?.item?.status === 'live' ? snap.item : null;
  const secs = item ? Math.max(0, Math.ceil((item.endsAt - now()) / 1000)) : 0;
  return (
    <div className="glass absolute bottom-7 left-1/2 flex w-[min(440px,calc(100%-32px))] -translate-x-1/2 items-center gap-3.5 rounded-[26px] bg-white/80 p-3.5">
      <div className="min-w-0 flex-1">
        <div className="truncate text-xs font-bold uppercase tracking-wider text-violet">{item ? item.name : 'Up next'}</div>
        <div key={item?.currentCents ?? 'x'} className={`num roll font-bold leading-tight ${item ? 'text-[34px]' : 'text-[22px] sm:text-[28px]'}`}>{item ? usd(item.currentCents ?? item.minNextCents ?? 0) : 'Starting soon'}</div>
      </div>
      {item && <div className={`num grid h-[54px] w-[54px] place-items-center rounded-full border-[5px] text-[15px] font-bold ${secs <= 5 ? 'border-warn text-warn' : 'border-teal text-teal'}`} role="timer" aria-label={`${secs} seconds left`}>{clock(secs)}</div>}
      <Link href={`/live/${slug}`} className="btn gold h-14 whitespace-nowrap rounded-2xl px-5 text-[17px] font-bold">{item ? `Bid ${usd(item.minNextCents ?? 0)}` : 'Join show'}</Link>
    </div>
  );
}
