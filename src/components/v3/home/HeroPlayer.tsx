'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useLive } from '../live/LiveContext';
import { Icon } from '../Icon';

const DOTS = ['#F3D98B', '#34D8C8', '#B9A6FF', '#FFB3C7', '#9EF0E4'];
const usd0 = (c: number | null | undefined) => (c == null ? '—' : `$${Math.round(c / 100).toLocaleString('en-US')}`);
const STARS = Array.from({ length: 14 }, (_, i) => ({ left: (i * 29) % 100, top: (i * 41) % 100, delay: (i * 0.4).toFixed(1) }));
const SPARKS: [number, number, number, string, string][] = [[-84, 80, 5, '#E8C766', '0s'], [-58, 90, 3, '#9EF0E4', '-.8s'], [-30, 96, 4, '#F2C6FF', '-2.1s'], [6, 98, 3, '#E8C766', '-1.4s'], [34, 94, 5, '#9EF0E4', '-2.7s'], [62, 88, 3, '#E8C766', '-.4s'], [84, 80, 4, '#F2C6FF', '-1.9s']];

export type HeroShow = { slug: string; title: string; startsAt: number; spots: { key: string; name: string }[] } | null;
export type RecentSale = { name: string; cents: number; who: string };

function useNow(on: boolean, skew: number) {
  const [now, setNow] = useState(() => Date.now() + skew);
  useEffect(() => {
    if (!on) return;
    const t = setInterval(() => { if (!document.hidden) setNow(Date.now() + skew); }, 1000);
    return () => clearInterval(t);
  }, [on, skew]);
  return now;
}

/** The stage on the right of the home hero. Live data when a show is on air, otherwise the next show. */
export function HeroPlayer({ show, photos, recent, upcoming = [] }: { show: HeroShow; photos: string[]; recent: RecentSale[]; upcoming?: { title: string; when: string; href: string }[] }) {
  const live = useLive();
  const isLive = live.live && !!live.item;
  const now = useNow(true, live.skew);
  const it = live.item;
  const secs = it && it.status === 'live' ? Math.max(0, Math.ceil((it.endsAt - now) / 1000)) : 0;
  const ringFull = 30;
  const spotIdx = it?.spotKey && show ? show.spots.findIndex((s) => s.key === it.spotKey) : -1;
  const cards = [0, 1, 2].map((j) => photos[j % Math.max(1, photos.length)]).filter(Boolean);
  const feed = isLive && live.bids.length
    ? live.bids.slice(0, 5).map((b) => ({ who: b.who, cents: b.cents, key: b.key }))
    : recent.slice(0, 5).map((r, i) => ({ who: r.who, cents: r.cents, key: `r${i}` }));
  const top = feed[0];
  const until = show ? Math.max(0, Math.floor((show.startsAt - now) / 1000)) : 0;
  const pad = (n: number) => String(n).padStart(2, '0');
  const countdown = until === 0 ? 'Starting soon' : until >= 86400 ? `${Math.floor(until / 86400)}d ${Math.floor((until % 86400) / 3600)}h` : `${pad(Math.floor(until / 3600))}:${pad(Math.floor((until % 3600) / 60))}:${pad(until % 60)}`;
  const href = show ? (isLive ? `/live/${show.slug}` : `/show/${show.slug}`) : '/shop';

  return (
    <div className="up d2 heroPlayer" style={{ position: 'relative', height: 410, borderRadius: 22, overflow: 'hidden', background: 'var(--player-bg)', boxShadow: 'var(--player-shadow)', display: 'flex', flexDirection: 'column', gap: 12, padding: 14 }}>
      <div aria-hidden="true" style={{ position: 'absolute', inset: 0 }}>
        {STARS.map((s, i) => <span key={i} className="tw" style={{ position: 'absolute', left: `${s.left}%`, top: `${s.top}%`, width: 2, height: 2, borderRadius: 9, background: 'var(--star)', animationDelay: `-${s.delay}s` }} />)}
      </div>
      <div style={{ position: 'relative', zIndex: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <div style={{ display: 'flex', gap: 6 }}>
          {isLive
            ? <span className="bc ring" style={{ background: 'var(--live)', color: '#fff', padding: '2px 9px', borderRadius: 6, fontSize: 13, letterSpacing: '.08em' }}>Live</span>
            : <span className="bc" style={{ background: 'var(--chip-bg)', color: 'var(--gold-ink)', border: '1px solid var(--gold-line3)', padding: '2px 9px', borderRadius: 6, fontSize: 13, letterSpacing: '.08em' }}>{show ? 'Next show' : 'Studio'}</span>}
          {isLive && (
            <span className="glass" style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '2px 9px', borderRadius: 6, fontSize: 12 }}>
              <Icon name="eye" size={13} /><span className="num">{live.viewers.toLocaleString('en-US')}</span> watching
            </span>
          )}
        </div>
        {show && <span className="glass" style={{ padding: '2px 9px', borderRadius: 6, fontSize: 12, maxWidth: '55%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{show.title}</span>}
      </div>

      <div style={{ position: 'relative', zIndex: 2, flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto', gap: 12 }}>
        <div className="stage" style={{ position: 'relative' }}>
          <div aria-hidden="true" style={{ position: 'absolute', left: '50%', top: -70, width: 300, height: 'calc(100% + 150px)', transform: 'translateX(-50%)', clipPath: 'polygon(40% 0,60% 0,100% 100%,0 100%)', background: 'linear-gradient(180deg,var(--cone),transparent 70%)', pointerEvents: 'none' }} />
          <div aria-hidden="true" style={{ position: 'absolute', left: '50%', bottom: 4, width: 230, height: 24, transform: 'translateX(-50%)', borderRadius: '50%', background: 'radial-gradient(ellipse, rgba(20,15,60,.3), transparent 70%)', filter: 'blur(4px)' }} />
          <div style={{ position: 'absolute', left: '50%', top: '50%', width: 0, height: 0 }}>
            <div aria-hidden="true">
              {SPARKS.map(([l, t, s, c, d], i) => <span key={i} className="spk" style={{ position: 'absolute', left: l, top: t, width: s, height: s, borderRadius: '50%', background: c, boxShadow: `0 0 ${s > 3 ? 8 : 6}px ${c}`, animationDelay: d }} />)}
            </div>
            <div style={{ position: 'absolute', left: -132, top: 80, width: 264, height: 38, borderRadius: '50%', border: '2px solid rgba(232,199,102,.75)', background: 'radial-gradient(ellipse, rgba(232,199,102,.25), transparent 70%)', boxShadow: '0 0 26px rgba(232,199,102,.45), inset 0 0 16px rgba(232,199,102,.3)' }} />
            <span className="wvLoop" aria-hidden="true" style={{ position: 'absolute', left: -132, top: 80, width: 264, height: 38, borderRadius: '50%', border: '2px solid #E8C766' }} />
            <div aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, animation: 'bob 5s ease-in-out infinite' }}>
              {cards.map((src, j) => (
                <div key={j} className="fanC" style={{ position: 'absolute', width: 110, left: -55, top: -78, padding: 5, borderRadius: 12, background: 'linear-gradient(150deg,#C9D6FF,#7C8CF0 30%,#F2C6FF 55%,#9EF0E4 80%,#E6ECFF)', animationDelay: `-${j * 3}s` }}>
                  <div className="shine" style={{ borderRadius: 7, overflow: 'hidden' }}>
                    <Image src={src} alt="" width={100} height={140} sizes="100px" priority={j === 0} style={{ display: 'block', width: '100%', height: 'auto', aspectRatio: '5/7', objectFit: 'cover' }} />
                  </div>
                </div>
              ))}
            </div>
            {top && (
              <span key={top.key} className="glass plA" style={{ position: 'absolute', left: 76, top: -104, zIndex: 3, display: 'flex', alignItems: 'center', gap: 6, padding: '3px 9px', borderRadius: 99, fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap' }}>
                <b className="goldtext">{isLive ? usd0(top.cents) : 'Sold'}</b><span style={{ color: 'var(--muted)' }}>@{top.who}</span>
              </span>
            )}
          </div>
        </div>
        <div className="glass hideSm" aria-label={isLive ? 'Latest bids' : 'Recent sales'} style={{ width: 176, borderRadius: 14, padding: 10, display: 'flex', flexDirection: 'column', gap: 6, overflow: 'hidden' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 2px 5px', borderBottom: '1px solid var(--line)' }}>
            <span className="bc" style={{ fontSize: 12, letterSpacing: '.1em', color: 'var(--muted)' }}>{isLive ? 'Latest bids' : feed.length ? 'Recent sales' : 'Coming up'}</span>
            {isLive && <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--muted)' }}><span className="dot" style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--live)' }} />Live</span>}
          </div>
          {feed.length === 0 && isLive && <span style={{ fontSize: 12, color: 'var(--muted)', padding: '6px 2px' }}>Waiting for the first bid</span>}
          {feed.length === 0 && !isLive && upcoming.slice(0, 4).map((u, j) => (
            <Link key={u.href} href={u.href} className={j === 0 ? 'slideIn' : ''} style={{ display: 'flex', flexDirection: 'column', gap: 1, padding: '6px 8px', borderRadius: 9, fontSize: 12, ...(j === 0 ? { background: 'var(--soft2)', border: '1px solid var(--gold-line2)' } : { border: '1px solid transparent' }) }}>
              <b style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{u.title}</b>
              <span className="bc" style={{ color: 'var(--teal)', fontSize: 12, letterSpacing: '.04em' }}>{u.when}</span>
            </Link>
          ))}
          {feed.map((f, j) => (
            <div key={f.key} className={j === 0 ? 'slideIn' : ''} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 8px', borderRadius: 9, fontSize: 12, ...(j === 0 ? { background: 'var(--soft2)', border: '1px solid var(--gold-line2)' } : { border: '1px solid transparent', opacity: 1 - j * 0.12 }) }}>
              <span style={{ width: 20, height: 20, borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: 10, fontWeight: 700, color: '#0A1030', background: DOTS[j % DOTS.length], flex: 'none' }}>{f.who.slice(0, 1).toUpperCase()}</span>
              <span style={{ flex: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontWeight: 600 }}>@{f.who}</span>
              <b className={j === 0 ? 'goldtext' : ''} style={{ fontVariantNumeric: 'tabular-nums' }}>{usd0(f.cents)}</b>
            </div>
          ))}
        </div>
      </div>

      <div className="glass" style={{ position: 'relative', zIndex: 2, padding: '12px 14px', borderRadius: 14, display: 'flex', alignItems: 'center', gap: 14 }}>
        {isLive && it ? (
          <>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 10.5, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--muted)' }}>Now selling{spotIdx >= 0 && show ? ` · spot ${spotIdx + 1} of ${show.spots.length}` : ''}</div>
              <div style={{ fontWeight: 700, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{it.name}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 11, color: 'var(--muted)' }}>Current bid{it.leaderName ? ` · @${it.leaderName}` : ''}</div>
              <div className="bc goldtext" style={{ fontSize: 30, lineHeight: 1 }}>{usd0(it.currentCents ?? it.minNextCents)}</div>
            </div>
            <div style={{ position: 'relative', width: 48, height: 48, flex: 'none' }} role="timer" aria-label={`${secs} seconds left`}>
              <svg viewBox="0 0 60 60" width="48" height="48" style={{ transform: 'rotate(-90deg)' }} aria-hidden="true">
                <circle cx="30" cy="30" r="26" fill="none" stroke="var(--l10)" strokeWidth="4" />
                <circle cx="30" cy="30" r="26" fill="none" stroke={secs <= 3 ? 'var(--warn)' : 'var(--teal)'} strokeWidth="4" strokeLinecap="round" strokeDasharray="163" strokeDashoffset={Math.round(163 * (1 - Math.min(1, secs / ringFull)))} style={{ transition: 'stroke-dashoffset 1s linear, stroke .3s' }} />
              </svg>
              <span className="bc" style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: 16, color: secs <= 3 ? 'var(--warn)' : 'var(--teal)' }}>{secs >= 60 ? `${Math.floor(secs / 60)}:${pad(secs % 60)}` : `0:${pad(secs)}`}</span>
            </div>
            <Link href={href} className="btn gold" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 13.5, borderRadius: 11, padding: '0 16px', height: 42, whiteSpace: 'nowrap', color: '#0A1030' }}>
              Bid {usd0(it.minNextCents ?? it.currentCents)}
            </Link>
          </>
        ) : show ? (
          <>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 10.5, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--muted)' }}>Starts in</div>
              <div className="bc goldtext" style={{ fontSize: 30, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }} suppressHydrationWarning>{countdown}</div>
            </div>
            <Link href={href} className="btn gold" style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 13.5, borderRadius: 11, padding: '0 16px', height: 42, whiteSpace: 'nowrap', color: '#0A1030' }}>
              <Icon name="bell" size={14} />See spots
            </Link>
          </>
        ) : (
          <>
            <div style={{ flex: 1, minWidth: 0, fontWeight: 600 }}>No show on the schedule yet</div>
            <Link href="/shop" className="btn gold" style={{ display: 'inline-flex', alignItems: 'center', fontWeight: 700, fontSize: 13.5, borderRadius: 11, padding: '0 16px', height: 42, color: '#0A1030' }}>Shop singles</Link>
          </>
        )}
      </div>
    </div>
  );
}
