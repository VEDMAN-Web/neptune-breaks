'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Icon } from '../Icon';
import { BrandMark } from '@/components/brand/Brand';
import { EYEBROW, H2, GOLD_BTN } from '../ui';

/**
 * The home page showcase from the approved design: example bids, timer, spot board and counts that
 * animate on their own. Each part ticks once a second, and only while it is on screen and the tab is open.
 */
function useTick(ref: React.RefObject<HTMLElement | null>) {
  const [s, setS] = useState(0);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let on = true;
    const io = new IntersectionObserver(([e]) => { on = e.isIntersecting; }, { threshold: 0.05 });
    if (ref.current) io.observe(ref.current);
    const t = setInterval(() => { if (on && !document.hidden) setS((x) => x + 1); }, 1000);
    return () => { io.disconnect(); clearInterval(t); };
  }, [ref]);
  return s;
}

const PEOPLE_COLORS = ['#F3D98B', '#34D8C8', '#B9A6FF', '#FFB3C7', '#9EF0E4'];
const STARS = Array.from({ length: 14 }, (_, i) => ({ left: (i * 29) % 100, top: (i * 41) % 100, delay: (i * 0.4).toFixed(1) }));
const SPARKS: [number, number, number, string, string][] = [[-112, 100, 5, '#E8C766', '0s'], [-78, 110, 3, '#9EF0E4', '-.8s'], [-40, 116, 4, '#F2C6FF', '-2.1s'], [8, 118, 3, '#E8C766', '-1.4s'], [46, 114, 5, '#9EF0E4', '-2.7s'], [84, 108, 3, '#E8C766', '-.4s'], [112, 100, 4, '#F2C6FF', '-1.9s']];
const FAN_POS: React.CSSProperties[] = [
  { transform: 'rotate(-4deg)', zIndex: 3, boxShadow: 'var(--cardglow)' },
  { transform: 'translate(-94px,14px) rotate(-13deg) scale(.88)', zIndex: 2 },
  { transform: 'translate(94px,14px) rotate(10deg) scale(.88)', zIndex: 1 },
];

export function HeroDemo({ images, title, teams, bidders, href }: { images: string[]; title: string; teams: string[]; bidders: string[]; href: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const s = useTick(ref);
  const people = bidders.length ? bidders : ['@ana'];
  const round = Math.floor(s / 8), k = s % 8, bid = 60 + (round % 5) * 9 + k * 4, bi = (k + round) % people.length, timer = Math.max(1, 7 - k);
  const feed = [0, 1, 2, 3, 4].map((j) => ({ who: people[(bi - j + 50) % people.length], c: PEOPLE_COLORS[(bi - j + 50) % PEOPLE_COLORS.length], amt: bid - j * 4 }));
  const fanFront = Math.floor(s / 3) % 3;
  const fan = [0, 1, 2].map((j) => ({ img: images[(j * 2 + 1) % Math.max(1, images.length)], style: FAN_POS[(j - fanFront + 3) % 3] }));
  const live = 12400 + Math.round(160 * Math.sin(s / 4) + 45 * Math.sin(s * 1.3));
  const ringColor = timer <= 2 ? 'var(--warn)' : 'var(--teal)';
  return (
    <div ref={ref} className="up d2 heroPlayer" style={{ position: 'relative', height: 464, borderRadius: 22, overflow: 'hidden', background: 'var(--player-bg)', boxShadow: 'var(--player-shadow)', display: 'flex', flexDirection: 'column', gap: 12, padding: 14 }}>
      <div aria-hidden="true" style={{ position: 'absolute', inset: 0 }}>
        {STARS.map((st, i) => <span key={i} className="tw" style={{ position: 'absolute', left: `${st.left}%`, top: `${st.top}%`, width: 2, height: 2, borderRadius: 9, background: 'var(--star)', animationDelay: `-${st.delay}s` }} />)}
      </div>
      <div style={{ position: 'relative', zIndex: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: 6 }}>
          <span className="bc ring" style={{ background: 'var(--live)', color: '#fff', padding: '2px 9px', borderRadius: 6, fontSize: 13, letterSpacing: '.08em' }}>Live</span>
          <span className="glass" style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '2px 9px', borderRadius: 6, fontSize: 12 }}><Icon name="eye" size={13} /><span className="num" suppressHydrationWarning>{live.toLocaleString('en-US')}</span> watching</span>
        </div>
        <span className="glass" style={{ display: 'flex', alignItems: 'center', gap: 7, padding: '3px 9px', borderRadius: 6, fontSize: 12 }}><BrandMark height={18} /><span className="hideSm">{title}</span></span>
      </div>
      <div style={{ position: 'relative', zIndex: 2, flex: 1, minHeight: 0, display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto', gap: 12 }}>
        <div className="stage" style={{ position: 'relative' }}>
          <div aria-hidden="true" style={{ position: 'absolute', left: '50%', top: -70, width: 300, height: 'calc(100% + 150px)', transform: 'translateX(-50%)', clipPath: 'polygon(40% 0,60% 0,100% 100%,0 100%)', background: 'linear-gradient(180deg,var(--cone),transparent 70%)', pointerEvents: 'none' }} />
          <div aria-hidden="true" style={{ position: 'absolute', left: '50%', bottom: 4, width: 230, height: 24, transform: 'translateX(-50%)', borderRadius: '50%', background: 'radial-gradient(ellipse, rgba(20,15,60,.3), transparent 70%)', filter: 'blur(4px)' }} />
          <div className="heroFan" style={{ position: 'absolute', left: '50%', top: '50%', width: 0, height: 0 }}>
            <div aria-hidden="true">{SPARKS.map(([l, t, sz, c, d], i) => <span key={i} className="spk" style={{ position: 'absolute', left: l, top: t, width: sz, height: sz, borderRadius: '50%', background: c, boxShadow: `0 0 ${sz > 3 ? 8 : 6}px ${c}`, animationDelay: d }} />)}</div>
            <div style={{ position: 'absolute', left: -168, top: 98, width: 336, height: 44, borderRadius: '50%', border: '2px solid rgba(232,199,102,.75)', background: 'radial-gradient(ellipse, rgba(232,199,102,.25), transparent 70%)', boxShadow: '0 0 26px rgba(232,199,102,.45), inset 0 0 16px rgba(232,199,102,.3)' }} />
            <span key={`w${s}`} className={s % 2 ? 'wvA' : 'wvB'} aria-hidden="true" style={{ position: 'absolute', left: -168, top: 98, width: 336, height: 44, borderRadius: '50%', border: '2px solid #E8C766' }} />
            <div aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0, animation: 'bob 5s ease-in-out infinite' }}>
              {fan.map((c, j) => (
                <div key={j} className="fan" style={{ position: 'absolute', width: 160, left: -80, top: -122, padding: 6, borderRadius: 14, background: 'linear-gradient(150deg,#C9D6FF,#7C8CF0 30%,#F2C6FF 55%,#9EF0E4 80%,#E6ECFF)', ...c.style }}>
                  <div className="shine" style={{ borderRadius: 9, overflow: 'hidden' }}>
                    <Image src={c.img} alt="" width={148} height={207} sizes="280px" quality={88} priority={j === 0} style={{ display: 'block', width: '100%', height: 'auto', aspectRatio: '5/7', objectFit: 'cover' }} />
                  </div>
                </div>
              ))}
            </div>
            <span key={`p${s}`} className={`glass ${s % 2 ? 'plA' : 'plB'}`} style={{ position: 'absolute', left: 88, top: -140, zIndex: 3, display: 'flex', alignItems: 'center', gap: 6, padding: '3px 9px', borderRadius: 99, fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap' }}>
              <b className="goldtext">{k === 0 ? 'Opening bid' : '+$4'}</b><span style={{ color: 'var(--muted)' }}>{people[bi]}</span>
            </span>
          </div>
        </div>
        <div className="glass hideSm" aria-label="Latest bids" style={{ width: 176, borderRadius: 14, padding: 10, display: 'flex', flexDirection: 'column', gap: 6, overflow: 'hidden' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 2px 5px', borderBottom: '1px solid var(--line)' }}>
            <span className="bc" style={{ fontSize: 12, letterSpacing: '.1em', color: 'var(--muted)' }}>Latest bids</span>
            <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: 'var(--muted)' }}><span className="dot" style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--live)' }} />Live</span>
          </div>
          {feed.map((f, j) => (
            <div key={j === 0 ? `f${s}` : j} className={j === 0 ? 'slideIn' : ''} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 8px', borderRadius: 9, fontSize: 12, ...(j === 0 ? { background: 'var(--soft2)', border: '1px solid var(--gold-line2)' } : { border: '1px solid transparent', opacity: 1 - j * 0.12 }) }}>
              <span style={{ width: 20, height: 20, borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: 10, fontWeight: 700, color: '#0A1030', background: f.c, flex: 'none' }}>{f.who.replace('@', '').slice(0, 1).toUpperCase()}</span>
              <span style={{ flex: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontWeight: 600 }}>{f.who}</span>
              <b className={j === 0 ? 'goldtext' : ''} style={{ fontVariantNumeric: 'tabular-nums' }}>${f.amt}</b>
            </div>
          ))}
        </div>
      </div>
      <div className="glass heroBar" style={{ position: 'relative', zIndex: 2, padding: '12px 14px', borderRadius: 14, display: 'flex', alignItems: 'center', gap: 14 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 10.5, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--muted)' }}>Now selling · spot {14 + (round % 16)} of 30</div>
          <div style={{ fontWeight: 700, fontSize: 14 }}>{teams[round % Math.max(1, teams.length)]}, team spot</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 11, color: 'var(--muted)' }}>Current bid · {people[bi]}</div>
          <div className="bc goldtext" style={{ fontSize: 30, lineHeight: 1 }}>${bid}</div>
        </div>
        <div style={{ position: 'relative', width: 48, height: 48, flex: 'none' }} role="timer" aria-label={`${timer} seconds left`}>
          <svg viewBox="0 0 60 60" width="48" height="48" style={{ transform: 'rotate(-90deg)' }} aria-hidden="true">
            <circle cx="30" cy="30" r="26" fill="none" stroke="var(--l10)" strokeWidth="4" />
            <circle cx="30" cy="30" r="26" fill="none" stroke={ringColor} strokeWidth="4" strokeLinecap="round" strokeDasharray="163" strokeDashoffset={Math.round(163 * (1 - timer / 7))} style={{ transition: 'stroke-dashoffset 1s linear, stroke .3s' }} />
          </svg>
          <span className="bc" style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: 16, color: ringColor }}>0:0{timer}</span>
        </div>
        <Link href={href} className="btn gold" style={{ ...GOLD_BTN, height: 42 }}><span>Bid ${bid + 4}</span></Link>
      </div>
    </div>
  );
}

/** Counts strip: the watcher count drifts around its base, the other numbers roll down and back up. */
export function StatsDemo({ watching, items }: { watching: number; items: { value: string; label: string }[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const s = useTick(ref);
  const ease = (n: number) => Math.round(n * Math.min(1, s / 2));
  const live = watching + Math.round(160 * Math.sin(s / 4) + 45 * Math.sin(s * 1.3));
  const roll = (target: number, i: number) => { const from = target > 5 ? 0 : 9; const p = (s + i * 3) % 12; return p >= 3 ? target : Math.round(from + (target - from) * (p / 3)); };
  return (
    <div ref={ref} className="glass edge rvs statGrid" style={{ display: 'grid', gridTemplateColumns: `repeat(${items.length},1fr)`, borderRadius: 18, overflow: 'hidden' }}>
      {items.map((x, i) => {
        const n = Number(x.value);
        const v = x.value === 'live' ? (s < 2 ? ease(live) : live).toLocaleString('en-US') : Number.isFinite(n) ? String(roll(n, i)) : x.value;
        return (
          <div key={i} style={{ padding: '20px 22px', borderLeft: i ? '1px solid var(--line)' : undefined, textAlign: 'center' }}>
            <div className="bc goldtext num" style={{ fontSize: 42, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }} suppressHydrationWarning>{v}</div>
            <div style={{ marginTop: 4, fontSize: 12.5, color: 'var(--muted)' }}>{x.label}</div>
          </div>
        );
      })}
    </div>
  );
}

const CODES = 'ARI ATL BAL BUF CAR CHI CIN CLE DAL DEN DET GB HOU IND JAX KC LV LAC LAR MIA MIN NE NO NYG NYJ PHI PIT SF SEA TB'.split(' ');
const ORDER = [8, 11, 15, 3, 10, 25, 27, 19, 0, 22, 6, 13, 28, 1, 17, 24, 4, 20, 9, 29, 2, 14, 21, 5, 26, 12, 18, 7, 23, 16];
const HUES = [['#5B45F0', '#3420C4'], ['#0A7D70', '#065A51'], ['#C93A30', '#8E1F18'], ['#2F6FE0', '#1A4FA0'], ['#B8329A', '#7E1A68'], ['#C2570F', '#8A3F0C'], ['#1B7F45', '#0F5E33'], ['#4F46E5', '#2A2290'], ['#D1335B', '#8E1530'], ['#0E7490', '#0A4F63']];
const TILE: React.CSSProperties = { height: 52, borderRadius: 10, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 1, transition: 'background .4s, color .4s' };

/** The spot board filling up: spots sell one by one in their own colours, the shimmering one is on the block. */
export function BoardDemo({ label, title, text, cta, href }: { label: string; title: string; text: string; cta: string; href: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const s = useTick(ref);
  const soldN = 6 + (Math.floor(s / 2) % 24);
  const sold = new Set(ORDER.slice(0, soldN));
  const nowI = ORDER[soldN % 30];
  return (
    <div ref={ref} className="glass edge boardGrid" style={{ borderRadius: 20, padding: 26, display: 'grid', gridTemplateColumns: '330px 1fr', gap: 30, alignItems: 'center' }}>
      <div aria-hidden="true" style={{ position: 'absolute', inset: 0, borderRadius: 'inherit', overflow: 'hidden', pointerEvents: 'none' }}>
        <div className="aur" style={{ position: 'absolute', right: -80, top: -140, width: 440, height: 440, borderRadius: '50%', background: 'radial-gradient(circle, var(--glow1), transparent 62%)' }} />
        <div className="aur" style={{ position: 'absolute', left: '32%', bottom: -200, width: 460, height: 460, borderRadius: '50%', background: 'radial-gradient(circle, var(--glow2), transparent 62%)', animationDelay: '-9s' }} />
        <div className="aur" style={{ position: 'absolute', left: -160, top: -60, width: 380, height: 380, borderRadius: '50%', background: 'radial-gradient(circle, var(--glow3), transparent 62%)', animationDelay: '-15s' }} />
      </div>
      <div style={{ position: 'relative' }}>
        <div style={EYEBROW}>{label}</div>
        <h2 style={H2}>{title}</h2>
        <p className="desc" style={{ margin: '10px 0 0', color: 'var(--muted)' }}>{text}</p>
        <div style={{ marginTop: 14, display: 'flex', gap: 14, fontSize: 12, color: 'var(--muted)', flexWrap: 'wrap' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 12, height: 12, borderRadius: 3, background: 'linear-gradient(135deg,#5B45F0,#D1335B 50%,#0A7D70)' }} />Sold</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span className="block" style={{ width: 12, height: 12, borderRadius: 3, animation: 'holoB 2.4s ease-in-out infinite alternate' }} />On the block</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 12, height: 12, borderRadius: 3, background: 'var(--tile)' }} />Open</span>
        </div>
        <div style={{ marginTop: 18, display: 'flex', alignItems: 'baseline', gap: 8 }}><span className="bc goldtext" style={{ fontSize: 44, lineHeight: 1 }}>{soldN}</span><span style={{ color: 'var(--muted)' }}>of 30 spots sold</span></div>
        <div className="bar" style={{ marginTop: 10 }}><span style={{ width: `${Math.round((soldN / 30) * 100)}%` }} /></div>
        <Link href={href} className="btn gold" style={{ ...GOLD_BTN, marginTop: 18 }}>{cta}</Link>
      </div>
      <div className="spotGrid" aria-label="Team spots" style={{ position: 'relative', display: 'grid', gridTemplateColumns: 'repeat(6,1fr)', gap: 8 }}>
        {CODES.map((c, i) => {
          const h = HUES[(i * 3) % 10];
          if (sold.has(i)) return <div key={c + 's'} className="sold" style={{ ...TILE, color: '#fff', textShadow: '0 1px 1px rgba(0,0,0,.2)', background: `linear-gradient(160deg,rgba(255,255,255,.2),rgba(255,255,255,0) 45%), linear-gradient(135deg,${h[0]},${h[1]})`, boxShadow: `0 10px 20px -12px ${h[0]}, inset 0 1px 0 rgba(255,255,255,.25)` }}><span className="bc" style={{ fontSize: 15, letterSpacing: '.04em' }}>{c}</span><span style={{ fontSize: 10.5, fontWeight: 600 }}>${40 + ((i * 13) % 90)}</span></div>;
          if (i === nowI) return <div key={c + 'n'} className="block" style={{ ...TILE, color: 'var(--ink)' }}><span className="bc" style={{ fontSize: 15, letterSpacing: '.04em' }}>{c}</span><span style={{ fontSize: 10.5, fontWeight: 600, whiteSpace: 'nowrap' }}>on <span className="hideSm">the </span>block</span></div>;
          return <div key={c} style={{ ...TILE, background: 'var(--tile)', color: 'var(--tile-ink)', boxShadow: `inset 0 -3px 0 ${h[0]}99` }}><span className="bc" style={{ fontSize: 15, letterSpacing: '.04em' }}>{c}</span><span style={{ fontSize: 10.5, fontWeight: 600 }}>open</span></div>;
        })}
      </div>
    </div>
  );
}
