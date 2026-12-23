'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useShow, type Ack, type Snapshot } from '@/lib/useShow';
import { usd } from '@/lib/money';
import { WatchVideo } from '@/components/live/Video';
import { JoinForm } from '../join/JoinForm';
import { Icon } from '../Icon';
import { BrandLogo, BrandMark } from '@/components/brand/Brand';

const HUES = [['#5B45F0', '#3420C4'], ['#0A7D70', '#065A51'], ['#C93A30', '#8E1F18'], ['#2F6FE0', '#1A4FA0'], ['#B8329A', '#7E1A68'], ['#C2570F', '#8A3F0C'], ['#1B7F45', '#0F5E33'], ['#4F46E5', '#2A2290'], ['#D1335B', '#8E1530'], ['#0E7490', '#0A4F63']];
const DOTS = ['#F3D98B', '#34D8C8', '#B9A6FF', '#FFB3C7', '#9EF0E4'];
const FAN_POS: React.CSSProperties[] = [
  { transform: 'rotate(-4deg)', zIndex: 3, boxShadow: 'var(--cardglow)' },
  { transform: 'translate(-90px,14px) rotate(-14deg) scale(.86)', zIndex: 2, opacity: 0.85 },
  { transform: 'translate(90px,14px) rotate(10deg) scale(.86)', zIndex: 1, opacity: 0.85 },
];
const BTN: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 13.5, borderRadius: 11, padding: '0 16px', height: 50, cursor: 'pointer', whiteSpace: 'nowrap' };
const GHOST: React.CSSProperties = { ...BTN, fontWeight: 600, border: '1px solid var(--line)', color: 'var(--ink)', background: 'var(--glass-bg)' };
const dollars = (c: number | null | undefined) => usd(c ?? 0, { cents: false });
const pad = (n: number) => String(n).padStart(2, '0');

type Pending = { event: string; data: Record<string, unknown> } | null;

/** The live room in the approved design: spot list, stage, bid panel, chat and bids. */
export function LiveRoomV3({ showId, slug, photos }: { showId: string; slug: string; photos: string[] }) {
  const { snap, viewers, connected, toast, setToast, extendedAt, emit, now } = useShow(showId);
  const [, tick] = useState(0);
  const [joinOpen, setJoinOpen] = useState(false);
  const [pending, setPending] = useState<Pending>(null);
  const [maxOpen, setMaxOpen] = useState(false);
  const [maxValue, setMaxValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [videoOn, setVideoOn] = useState(false);
  const [videoSetUp, setVideoSetUp] = useState(false);
  const [ctab, setCtab] = useState(0);
  const [bids, setBids] = useState<{ who: string; cents: number; key: string }[]>([]);
  const [fan, setFan] = useState(0);
  const lastSig = useRef('');

  useEffect(() => { const t = setInterval(() => { if (!document.hidden) tick((x) => x + 1); }, 250); return () => clearInterval(t); }, []);
  useEffect(() => { const t = setInterval(() => { if (!document.hidden) setFan((x) => x + 1); }, 3000); return () => clearInterval(t); }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 5000); return () => clearTimeout(t); }, [toast, setToast]);
  // Keep a short list of the latest bids from the snapshot and every price change after it.
  useEffect(() => {
    const it = snap?.item;
    if (!snap || !it) return;
    const sig = `${it.id}:${it.currentCents}:${it.leaderName}`;
    if (!lastSig.current && snap.bids) setBids(snap.bids.map((b) => ({ who: b.who, cents: b.cents, key: `${it.id}-${b.seq}` })));
    else if (sig !== lastSig.current && it.currentCents != null && it.leaderName) {
      const prevItem = lastSig.current.split(':')[0];
      setBids((p) => [{ who: it.leaderName!, cents: it.currentCents!, key: sig }, ...(prevItem === it.id ? p : [])].slice(0, 30));
    }
    lastSig.current = sig;
  }, [snap]);

  const act = useCallback(async (event: string, data: Record<string, unknown>) => {
    setBusy(true);
    const r = await emit(event, data);
    setBusy(false);
    if (!r.ok && (r.code === 'join' || r.code === 'profile' || r.code === 'card')) { setPending({ event, data }); setJoinOpen(true); return r; }
    if (!r.ok) setToast({ kind: 'error', text: r.message ?? 'That did not work', at: Date.now() });
    return r;
  }, [emit, setToast]);

  // While connecting, hold the same shapes as the room so nothing jumps when it opens.
  if (!snap?.show) return (
    <div className="liveGrid" style={{ maxWidth: 1240, margin: '0 auto', padding: '14px 20px 24px', display: 'grid', gridTemplateColumns: '232px 1fr 300px', gap: 14 }}>
      <div className="glass hideSm" style={{ borderRadius: 16, height: 560 }} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
        <div role="status" className="onDark" style={{ aspectRatio: '16/9', borderRadius: 18, display: 'grid', placeItems: 'center', color: '#fff', background: 'radial-gradient(ellipse at 50% 30%,#1E2E66 0%,#0B1230 55%,#050817 100%)' }}><div style={{ display: 'grid', justifyItems: 'center', gap: 14 }}><BrandMark height={74} className="brandLoad" />{connected ? 'Loading the show…' : 'Connecting…'}</div></div>
        <div className="glass" style={{ borderRadius: 18, height: 230 }} />
      </div>
      <div className="glass hideSm" style={{ borderRadius: 16, height: 560 }} />
    </div>
  );

  const { show, item, me } = snap;
  const live = item?.status === 'live' ? item : null;
  const secs = live ? Math.max(0, Math.ceil((live.endsAt - now()) / 1000)) : 0;
  const leading = !!live && !!me && live.leaderId === me.id;
  const nextCents = live?.minNextCents ?? 0;
  const spotIdx = show.spots.findIndex((s) => s.key === item?.spotKey);
  const spot = spotIdx >= 0 ? show.spots[spotIdx] : null;
  const mine = snap.sold.filter((s) => s.mine);
  const soldCount = snap.taken.length;
  const ringColor = secs <= 3 ? 'var(--warn)' : 'var(--teal)';
  const jump = nextCents + Math.max(500, Math.round(nextCents * 0.1 / 100) * 100);
  const needCard = !!pending && pending.event === 'bid';
  const status = live
    ? (live.leaderName ? (leading ? 'You lead' : `High bid by @${live.leaderName}`) : 'No bids yet. Open it.') + (leading && snap.myMaxCents ? ` · your max is ${dollars(snap.myMaxCents)}` : '')
    : item ? `${item.name} ${item.status === 'sold' ? `sold for ${dollars(item.finalCents)}${item.leaderName ? ` to ${item.leaderId === me?.id ? 'you' : '@' + item.leaderName}` : ''}` : 'did not sell'}` : 'Waiting for the next spot';

  const placeBid = (cents: number) => live && act('bid', { itemId: live.id, kind: 'bid', amountCents: cents });
  const placeMax = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!live) return;
    const r = await act('bid', { itemId: live.id, kind: 'max', amountCents: Math.round(Number(maxValue) * 100) });
    if (r.ok) { setMaxOpen(false); setMaxValue(''); }
  };

  return (
    <>
      <div className="liveGrid" style={{ maxWidth: 1240, margin: '0 auto', padding: '14px 20px 24px', display: 'grid', gridTemplateColumns: show.spots.length ? '232px 1fr 300px' : '1fr 300px', gap: 14, alignItems: 'stretch' }}>
        {show.spots.length > 0 && (
          <aside className="glass up liveSpots" style={{ borderRadius: 16, padding: 12, position: 'sticky', top: 68, display: 'flex', flexDirection: 'column', alignSelf: 'start' }} aria-label="Spot list">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}><b>Spots</b><span style={{ fontSize: 11.5, color: 'var(--muted)' }}>{soldCount} sold · {show.spots.length - soldCount} open</span></div>
            <div className="bar" style={{ margin: '8px 0 10px' }}><span style={{ width: `${Math.round((soldCount / show.spots.length) * 100)}%` }} /></div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 5 }}>
              {show.spots.map((s, i) => {
                const onBlock = live?.spotKey === s.key;
                const isMine = snap.sold.some((x) => x.spotKey === s.key && x.mine);
                const taken = snap.taken.includes(s.key);
                const h = HUES[(i * 3) % HUES.length];
                const base: React.CSSProperties = { height: 34, borderRadius: 8, display: 'grid', placeItems: 'center', transition: 'all .4s' };
                const st: React.CSSProperties = onBlock ? { ...base, color: 'var(--ink)' }
                  : isMine ? { ...base, color: '#0A1030' }
                    : taken ? { ...base, color: '#fff', background: `linear-gradient(135deg,${h[0]},${h[1]})` }
                      : { ...base, background: 'var(--tile)', color: 'var(--tile-ink)' };
                return <div key={s.key} className={onBlock ? 'block now' : isMine ? 'gold' : taken ? 'sold' : ''} style={st} title={`${s.name}${taken ? ', sold' : ''}`}><span className="bc" style={{ fontSize: 12.5 }}>{s.key}</span></div>;
              })}
            </div>
            <div className="desc" style={{ marginTop: 10, fontSize: 11.5, color: 'var(--muted)' }}>Win a team and every card pulled for it is yours.</div>
            <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--line)' }}>
              <b style={{ fontSize: 12.5 }}>Your spots</b>
              <div style={{ marginTop: 6, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {mine.length === 0 && <span style={{ fontSize: 12, color: 'var(--muted)' }}>Win one and it shows here</span>}
                {mine.map((m, i) => <span key={i} className="gold bc" style={{ padding: '2px 8px', borderRadius: 6, color: '#0A1030', fontSize: 12.5 }}>{m.spotKey ?? m.name} · {dollars(m.cents)}</span>)}
              </div>
            </div>
          </aside>
        )}

        <main style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
          <div className="up d1 onDark" style={{ position: 'relative', aspectRatio: '16/9', borderRadius: 18, overflow: 'hidden', background: 'radial-gradient(ellipse at 50% 30%,#1E2E66 0%,#0B1230 55%,#050817 100%)', boxShadow: 'var(--player-shadow)' }}>
            {!videoOn && (
              <>
                <div aria-hidden="true" style={{ position: 'absolute', left: '50%', top: '-10%', width: 340, height: '120%', transform: 'translateX(-50%)', clipPath: 'polygon(40% 0,60% 0,100% 100%,0 100%)', background: 'linear-gradient(180deg,rgba(158,240,228,.2),transparent 70%)' }} />
                <div className="stageCard" style={{ position: 'absolute', left: '50%', top: '48%', width: 0, height: 0 }}>
                  {spot ? (
                    <div className="pop" style={{ position: 'absolute', width: 150, left: -75, top: -105, aspectRatio: '5/7', borderRadius: 13, padding: 6, background: 'linear-gradient(150deg,#C9D6FF,#7C8CF0 30%,#F2C6FF 55%,#9EF0E4 80%,#E6ECFF)', boxShadow: 'var(--cardglow)' }} key={spot.key}>
                      <div style={{ width: '100%', height: '100%', borderRadius: 8, display: 'grid', placeItems: 'center', textAlign: 'center', color: '#fff', background: `linear-gradient(160deg,${spot.color},#16173A)` }}>
                        <span><span className="bc" style={{ display: 'block', fontSize: 46, lineHeight: 1 }}>{spot.key}</span><span style={{ display: 'block', marginTop: 4, fontSize: 11, letterSpacing: '.12em' }}>{spot.name.toUpperCase()}</span></span>
                      </div>
                    </div>
                  ) : photos.slice(0, 3).map((src, j) => (
                    <div key={j} className="fan" style={{ position: 'absolute', width: 150, left: -75, top: -105, padding: 6, borderRadius: 13, background: 'linear-gradient(150deg,#C9D6FF,#7C8CF0 30%,#F2C6FF 55%,#9EF0E4 80%,#E6ECFF)', ...FAN_POS[(j - (fan % 3) + 3) % 3] }}>
                      <div className="shine" style={{ borderRadius: 8, overflow: 'hidden' }}><Image src={src} alt="" width={138} height={193} sizes="280px" quality={88} priority={j === 0} style={{ display: 'block', width: '100%', height: 'auto', aspectRatio: '5/7', objectFit: 'cover' }} /></div>
                    </div>
                  ))}
                </div>
              </>
            )}
            <WatchVideo showId={showId} live={show.status === 'live'} onPlaying={setVideoOn} onSetUp={setVideoSetUp} />
            <div style={{ position: 'absolute', left: 12, top: 12, display: 'flex', gap: 6, zIndex: 3, flexWrap: 'wrap' }}>
              {show.status === 'live' && <span className="bc ring" style={{ background: 'var(--live)', color: '#fff', padding: '2px 9px', borderRadius: 6, fontSize: 13, letterSpacing: '.08em' }}>Live</span>}
              <span style={{ background: 'rgba(6,10,24,.6)', color: '#fff', padding: '2px 9px', borderRadius: 6, fontSize: 12 }}>{show.title}</span>
              <span style={{ background: 'rgba(6,10,24,.6)', color: '#fff', padding: '2px 9px', borderRadius: 6, fontSize: 12, display: 'flex', alignItems: 'center', gap: 5 }}><Icon name="eye" size={13} />{viewers.toLocaleString('en-US')}</span>
              {show.demo && <span style={{ background: 'rgba(6,10,24,.6)', color: '#F3D98B', padding: '2px 9px', borderRadius: 6, fontSize: 12 }} title="Practice bidders, no real money">Demo show</span>}
              {!connected && <span style={{ background: 'rgba(6,10,24,.6)', color: '#FFA25E', padding: '2px 9px', borderRadius: 6, fontSize: 12 }} role="status">Reconnecting…</span>}
            </div>
            {show.canHost && <Link href={`/host/${slug}`} className="hostLink" style={{ position: 'absolute', right: 12, top: 12, zIndex: 3, background: 'rgba(6,10,24,.6)', color: '#fff', padding: '4px 10px', borderRadius: 8, fontSize: 12, fontWeight: 600 }}>Host console</Link>}
            {videoSetUp && !videoOn && show.status === 'live' && <span style={{ position: 'absolute', left: 12, top: 44, zIndex: 3, background: 'rgba(6,10,24,.6)', color: '#fff', padding: '2px 9px', borderRadius: 6, fontSize: 12 }}>Waiting for the host&apos;s camera</span>}
            {show.status === 'live' && <BrandLogo height={36} className="stageLogo" style={{ position: 'absolute', right: 14, bottom: 12, zIndex: 2, opacity: .85 }} />}
            {toast && (
              <div key={toast.at} className="slideIn" role={toast.kind === 'error' || toast.kind === 'outbid' ? 'alert' : 'status'} style={{ position: 'absolute', zIndex: 3, left: 12, bottom: 12, display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', borderRadius: 12, background: 'rgba(6,10,24,.78)', color: '#fff', fontSize: 12.5, border: `1px solid ${toast.kind === 'error' || toast.kind === 'outbid' ? 'rgba(255,59,92,.6)' : 'rgba(232,199,102,.4)'}` }}>
                <span style={{ color: toast.kind === 'error' || toast.kind === 'outbid' ? '#FF7A90' : '#E8C766' }}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z" /><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" /></svg></span>{toast.text}
              </div>
            )}
            {show.status !== 'live' && (
              <div style={{ position: 'absolute', inset: 0, zIndex: 4, display: 'grid', placeItems: 'center', background: 'rgba(6,10,24,.45)', backdropFilter: 'blur(4px)' }}>
                <div style={{ textAlign: 'center', color: '#fff' }}>
                  <BrandMark height={64} style={{ margin: '0 auto 12px' }} />
                  <div className="bc" style={{ fontSize: 30 }}>{show.status === 'ended' ? 'This show has ended' : 'The show starts soon'}</div>
                  <Link href={show.status === 'ended' ? '/wins' : `/show/${slug}`} className="lnk" style={{ fontSize: 13 }}>{show.status === 'ended' ? 'See your wins' : 'See the spots'} →</Link>
                </div>
              </div>
            )}
          </div>

          <div className="glass edge up d2 bidPanel" style={{ borderRadius: 18, padding: '14px 16px', display: 'grid', gridTemplateColumns: '1fr auto auto', gap: 18, alignItems: 'center' }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 11, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--muted)' }}>{live ? 'On the block' : 'Last up'}{spot ? ` · spot ${spotIdx + 1} of ${show.spots.length}` : ''}</div>
              <div className="bc bidName" style={{ fontSize: 26, lineHeight: 1.05, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item?.name ?? 'Next spot coming up'}</div>
              <div className="bidStatus" style={{ marginTop: 4, fontSize: 12, color: leading ? 'var(--teal)' : 'var(--muted)', fontWeight: leading ? 600 : 400 }}>{status}</div>
            </div>
            <div style={{ textAlign: 'right', visibility: live || item?.finalCents ? 'visible' : 'hidden' }}>
              <div style={{ fontSize: 11.5, color: 'var(--muted)' }}>{live ? <>Current bid{live.leaderName && <span className="hideSm"> · @{live.leaderName}</span>}</> : 'Final price'}</div>
              <div key={live?.currentCents ?? 'x'} className="bc goldtext roll bidPrice" style={{ fontSize: 42, lineHeight: 1 }}>{dollars(live ? live.currentCents ?? live.minNextCents : item?.finalCents)}</div>
            </div>
            <div style={{ position: 'relative', width: 62, height: 62, visibility: live ? 'visible' : 'hidden' }} role="timer" aria-label={`${secs} seconds left`}>
              <svg viewBox="0 0 60 60" width="62" height="62" style={{ transform: 'rotate(-90deg)' }} aria-hidden="true">
                <circle cx="30" cy="30" r="26" fill="none" stroke="var(--line)" strokeWidth="4" />
                <circle cx="30" cy="30" r="26" fill="none" stroke={ringColor} strokeWidth="4" strokeLinecap="round" strokeDasharray="163" strokeDashoffset={Math.round(163 * (1 - Math.min(1, secs / 15)))} style={{ transition: 'stroke-dashoffset .25s linear' }} />
              </svg>
              <span className="bc" style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontSize: 19, color: ringColor }}>{Math.floor(secs / 60)}:{pad(secs % 60)}</span>
            </div>
            <div className="bidBtns" style={{ gridColumn: '1 / -1', display: 'grid', gridTemplateColumns: '1.5fr 1fr 1fr', gap: 8 }}>
              <button type="button" onClick={() => void placeBid(nextCents)} disabled={!live || busy || leading || secs === 0} className="btn gold" style={{ ...BTN, fontWeight: 700, fontSize: 16, border: 0, color: '#0A1030', opacity: !live || leading ? 0.6 : 1 }}>
                <span>{!live ? 'Waiting for the next spot' : leading ? 'You lead' : `Bid ${dollars(nextCents)}`}</span>
              </button>
              <button type="button" onClick={() => void placeBid(jump)} disabled={!live || busy || leading || secs === 0} className="btn" style={{ ...GHOST, opacity: !live || leading ? 0.6 : 1 }}><span>{live ? `Bid ${dollars(jump)}` : 'Jump bid'}</span></button>
              <button type="button" onClick={() => setMaxOpen((o) => !o)} disabled={!live} className="btn" style={{ ...GHOST, opacity: !live ? 0.6 : 1 }} aria-expanded={maxOpen}>Set a max bid</button>
            </div>
            {maxOpen && live && (
              <form onSubmit={placeMax} className="pop maxForm" style={{ gridColumn: '1 / -1', display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <label htmlFor="maxbid" style={{ fontSize: 12.5, color: 'var(--muted)' }}>We bid for you up to $</label>
                <input id="maxbid" className="field" inputMode="decimal" required value={maxValue} onChange={(e) => setMaxValue(e.target.value.replace(/[^\d.]/g, ''))} placeholder={String(Math.round((nextCents / 100) * 2))} style={{ width: 120 }} autoFocus />
                <button className="btn gold" disabled={busy} style={{ ...BTN, height: 40, fontWeight: 700, border: 0, color: '#0A1030' }}>Save max bid</button>
                <span style={{ fontSize: 12, color: 'var(--muted)' }}>Nobody sees it, the seller included. You pay only if you win.</span>
              </form>
            )}
            {Date.now() - extendedAt < 1500 && <p className="pop" style={{ gridColumn: '1 / -1', margin: 0, textAlign: 'center', fontSize: 12, fontWeight: 600, color: 'var(--warn)' }}>Late bid · clock reset</p>}
            <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap', fontSize: 11.5, color: 'var(--muted)' }}>
              <span>Bids are decided in the order they arrive. Late bids add time.</span>
              <span>{me?.hasCard ? `${me.card} · charged once after the show` : 'Charged once after the show · 18+'}</span>
            </div>
          </div>
        </main>

        <aside className="glass up d3 liveChat" style={{ borderRadius: 16, display: 'flex', flexDirection: 'column', position: 'sticky', top: 68, alignSelf: 'start', height: 'min(640px, calc(100vh - 90px))' }} aria-label="Chat and bids">
          {snap.giveaway && <Giveaway g={snap.giveaway} onEnter={() => act('giveaway:enter', { giveawayId: snap.giveaway!.id })} />}
          <div role="tablist" style={{ display: 'flex', gap: 18, padding: '0 14px', borderBottom: '1px solid var(--line)' }}>
            {['Chat', `Bids${bids.length ? ` (${bids.length})` : ''}`, 'Sold'].map((l, i) => <button key={l} type="button" role="tab" aria-selected={ctab === i} className={`tab${ctab === i ? ' on' : ''}`} onClick={() => setCtab(i)}>{l}</button>)}
          </div>
          {ctab === 0 && <Chat snap={snap} onSend={(text) => act('chat', { showId, text })} onReport={(chatId) => act('chat:report', { chatId })} />}
          {ctab === 1 && (
            <div style={{ flex: 1, overflow: 'auto', display: 'flex', flexDirection: 'column', gap: 6, padding: '12px 14px' }}>
              {bids.length === 0 && <span style={{ fontSize: 12.5, color: 'var(--muted)' }}>Every bid on this spot lands here as it happens.</span>}
              {bids.map((b, i) => (
                <div key={b.key} className={i === 0 ? 'slideIn' : ''} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 8px', borderRadius: 9, fontSize: 12.5, ...(i === 0 ? { background: 'var(--soft2)', border: '1px solid var(--gold-line2)' } : { border: '1px solid transparent' }) }}>
                  <span style={{ width: 22, height: 22, borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: 10, fontWeight: 700, color: '#0A1030', background: DOTS[i % DOTS.length], flex: 'none' }}>{b.who.slice(0, 1).toUpperCase()}</span>
                  <span style={{ flex: 1, minWidth: 0, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>@{b.who}</span>
                  <b className={i === 0 ? 'goldtext' : ''}>{dollars(b.cents)}</b>
                </div>
              ))}
            </div>
          )}
          {ctab === 2 && (
            <div style={{ flex: 1, overflow: 'auto', display: 'flex', flexDirection: 'column', padding: '8px 14px' }}>
              {snap.sold.length === 0 && <span style={{ fontSize: 12.5, color: 'var(--muted)', paddingTop: 4 }}>Sold spots and prices land here.</span>}
              {snap.sold.map((s, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '7px 0', borderBottom: '1px solid var(--line)', fontSize: 12.5 }}>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.name} · <span style={{ color: s.mine ? 'var(--gold-ink)' : 'var(--muted)', fontWeight: s.mine ? 700 : 400 }}>{s.mine ? 'you' : `@${s.buyer}`}</span></span>
                  <b>{dollars(s.cents)}</b>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>

      {joinOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 70, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--dimmer)', backdropFilter: 'blur(6px)', padding: 16 }} onClick={() => { setJoinOpen(false); setPending(null); }}>
          <div role="dialog" aria-modal="true" aria-label="Join to bid" onClick={(e) => e.stopPropagation()} className="glass edge pop" style={{ position: 'relative', width: '100%', maxWidth: 440, maxHeight: '100%', overflowY: 'auto', borderRadius: 20, padding: 24, display: 'flex', flexDirection: 'column', gap: 14, background: 'var(--panel)' }}>
            <button type="button" onClick={() => { setJoinOpen(false); setPending(null); }} aria-label="Close" className="arrow" style={{ position: 'absolute', zIndex: 2, right: 12, top: 12, fontSize: 18 }}>×</button>
            <b className="bc" style={{ fontSize: 15, letterSpacing: '.06em', color: 'var(--teal)', lineHeight: '24px' }}>Join to bid</b>
            <JoinForm start={{ signedIn: !!me, profileDone: !!me?.profileDone, hasCard: !!me?.hasCard }} next={`/live/${slug}`} needCard={needCard} mode="join" />
          </div>
        </div>
      )}
    </>
  );
}

function Chat({ snap, onSend, onReport }: { snap: Snapshot; onSend: (t: string) => Promise<Ack>; onReport: (id: string) => Promise<Ack> }) {
  const [text, setText] = useState('');
  const [reported, setReported] = useState<string[]>([]);
  const list = useRef<HTMLDivElement>(null);
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [snap.chat.length]);
  const send = async (t: string) => { if (!t.trim()) return; const r = await onSend(t.trim()); if (r.ok) setText(''); };
  return (
    <>
      <div ref={list} aria-live="polite" style={{ flex: 1, overflow: 'auto', display: 'flex', flexDirection: 'column', gap: 8, padding: '12px 14px' }}>
        {snap.chat.length === 0 && <span style={{ fontSize: 12.5, color: 'var(--muted)' }}>Say hi. The host reads chat between packs.</span>}
        {snap.chat.map((m, i) => (
          <div key={m.id ?? i} className="chatLine" style={{ display: 'flex', gap: 8, fontSize: 12.5, alignItems: 'flex-start' }}>
            <span style={{ width: 22, height: 22, flex: 'none', borderRadius: '50%', display: 'grid', placeItems: 'center', fontSize: 10, fontWeight: 700, color: '#0A1030', background: m.host ? '#E8C766' : DOTS[(m.name.length + i) % DOTS.length] }}>{m.name.slice(0, 1).toUpperCase()}</span>
            <span style={{ paddingTop: 2, minWidth: 0, flex: 1 }}><b style={{ color: m.host ? 'var(--gold-ink)' : 'var(--teal)' }}>{m.host ? `Host · ${m.name}` : m.name}</b> <span style={{ color: 'var(--muted2)', overflowWrap: 'anywhere' }}>{m.text}</span></span>
            {m.id && !m.host && m.name !== snap.me?.name && (reported.includes(m.id)
              ? <span style={{ fontSize: 11, color: 'var(--muted)' }}>Reported</span>
              : <button type="button" className="chatReport" aria-label={`Report message from ${m.name}`} onClick={async () => { const r = await onReport(m.id!); if (r.ok) setReported((x) => [...x, m.id!]); }} style={{ background: 'none', border: 0, padding: 0, fontSize: 11, color: 'var(--muted)', cursor: 'pointer' }}>Report</button>)}
          </div>
        ))}
      </div>
      <form onSubmit={(e) => { e.preventDefault(); void send(text); }} style={{ padding: 10, borderTop: '1px solid var(--line)', display: 'flex', gap: 6 }}>
        <div style={{ display: 'flex', gap: 4 }}>
          {[['🔥', 'var(--warn)', 'Send fire'], ['❤️', 'var(--live)', 'Send a heart'], ['💎', 'var(--teal)', 'Send a diamond']].map(([e, c, l]) => (
            <button key={l} type="button" className="btn" aria-label={l} onClick={() => void send(e)} style={{ width: 34, height: 36, borderRadius: 9, border: '1px solid var(--line)', background: 'var(--soft)', cursor: 'pointer', color: c, display: 'grid', placeItems: 'center', fontSize: 15 }}>{e}</button>
          ))}
        </div>
        <label htmlFor="chat-in" className="sr">Chat message</label>
        <input id="chat-in" className="field" maxLength={200} value={text} onChange={(e) => setText(e.target.value)} placeholder="Say something nice" autoComplete="off" style={{ height: 36 }} />
      </form>
    </>
  );
}

function Giveaway({ g, onEnter }: { g: NonNullable<Snapshot['giveaway']>; onEnter: () => Promise<Ack> }) {
  const [entered, setEntered] = useState(g.entered);
  useEffect(() => setEntered(g.entered), [g.entered, g.id]);
  return (
    <div style={{ margin: 10, borderRadius: 12, padding: 12, background: 'linear-gradient(135deg,rgba(var(--teal-rgb),.14),var(--glass-bg))', border: '1px solid rgba(var(--teal-rgb),.3)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 12.5 }}><b>Free giveaway</b><span style={{ color: 'var(--muted)' }}>{g.entrants} entered</span></div>
      <div style={{ fontSize: 13, marginTop: 2 }}>{g.prize}</div>
      {g.status === 'open'
        ? <button type="button" className="btn gold" disabled={entered} onClick={async () => { const r = await onEnter(); if (r.ok) setEntered(true); }} style={{ ...BTN, height: 36, width: '100%', marginTop: 8, fontWeight: 700, border: 0, color: '#0A1030' }}>{entered ? "You're in" : 'Enter free'}</button>
        : <div style={{ fontSize: 12.5, marginTop: 6 }}>Winner: <b>{g.winnerName}</b> · <Link className="lnk" href={`/fair/${g.id}`}>check the draw</Link></div>}
    </div>
  );
}
