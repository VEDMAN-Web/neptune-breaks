'use client';
import Link from 'next/link';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useShow, type Ack, type Snapshot } from '@/lib/useShow';
import { usd } from '@/lib/money';
import { clock } from '@/lib/clock';
import { JoinFlow } from '@/components/JoinFlow';
import { Logo } from '@/components/Logo';
import { WatchVideo } from './Video';

type Pending = { event: string; data: Record<string, unknown> } | null;

export function LiveRoom({ showId, art, cover }: { showId: string; art: string; cover: string | null }) {
  const { snap, viewers, connected, toast, setToast, extendedAt, emit, now, reconnect } = useShow(showId);
  const [, tick] = useState(0);
  const [joinOpen, setJoinOpen] = useState(false);
  const [pending, setPending] = useState<Pending>(null);
  const [maxOpen, setMaxOpen] = useState(false);
  const [maxValue, setMaxValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [spotsOpen, setSpotsOpen] = useState(false);
  const [videoOn, setVideoOn] = useState(false);
  const [videoSetUp, setVideoSetUp] = useState(false);

  useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 250); return () => clearInterval(t); }, []);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 5000); return () => clearTimeout(t); }, [toast, setToast]);

  /** Sends an action; if the server says "join first" or "add a card", opens the join sheet and replays it after. */
  const act = useCallback(async (event: string, data: Record<string, unknown>) => {
    setBusy(true);
    const r = await emit(event, data);
    setBusy(false);
    if (!r.ok && (r.code === 'join' || r.code === 'profile' || r.code === 'card')) {
      setPending({ event, data }); setJoinOpen(true); return r;
    }
    if (!r.ok) setToast({ kind: 'error', text: r.message ?? 'That did not work', at: Date.now() });
    return r;
  }, [emit, setToast]);

  const joined = useCallback(async () => {
    setJoinOpen(false);
    await reconnect();
    if (pending) { const p = pending; setPending(null); await act(p.event, p.data); }
  }, [pending, reconnect, act]);

  if (!snap?.show) {
    return <div className="grid min-h-screen place-items-center text-slate">{connected ? 'Loading the show…' : 'Connecting…'}</div>;
  }
  const { show, item, me } = snap;
  const live = item?.status === 'live' ? item : null;
  const secs = live ? Math.max(0, Math.ceil((live.endsAt - now()) / 1000)) : 0;
  const leading = !!live && !!me && live.leaderId === me.id;
  const nextCents = live?.minNextCents ?? 0;
  const pct = live ? Math.min(1, secs / 15) : 0;
  const spot = show.spots.find((s) => s.key === item?.spotKey);
  const needCard = !!pending && pending.event === 'bid';

  const placeBid = () => live && act('bid', { itemId: live.id, kind: 'bid', amountCents: nextCents });
  const placeMax = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!live) return;
    const cents = Math.round(Number(maxValue) * 100);
    const r = await act('bid', { itemId: live.id, kind: 'max', amountCents: cents });
    if (r.ok) { setMaxOpen(false); setMaxValue(''); }
  };

  return (
    <div className="relative min-h-screen overflow-x-clip">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="blob" style={{ width: 560, height: 560, left: -180, top: -160, background: 'var(--nb-glow1)' }} />
        <div className="blob" style={{ width: 520, height: 520, right: -160, top: 300, background: 'var(--nb-glow3)' }} />
      </div>

      <div className="relative mx-auto flex max-w-[1400px] flex-col gap-4 px-3 pb-6 pt-3 sm:px-5">
        <header className="glass flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[20px] px-4 py-2.5">
          <Logo />
          <span className="flex-1 sm:hidden" />
          <div className="order-last flex w-full min-w-0 items-center gap-2.5 sm:order-none sm:w-auto sm:flex-1">
            {show.status === 'live' && <span className="pulse-dot shrink-0 rounded-full bg-live px-2.5 py-0.5 text-xs font-bold tracking-wider text-white">LIVE</span>}
            {show.status === 'ended' && <span className="shrink-0 rounded-full bg-ink px-2.5 py-0.5 text-xs font-bold tracking-wider text-paper">ENDED</span>}
            <h1 className="truncate font-sans text-[15px] font-semibold normal-case tracking-normal">{show.title}</h1>
            <span className="num hidden shrink-0 text-sm text-slate sm:inline">· {viewers.toLocaleString('en-US')} watching</span>
          </div>
          {!connected && <span className="text-xs font-semibold text-warn" role="status">Reconnecting…</span>}
          <ThemeToggle />
          {show.canHost && <Link href={`/host/${show.slug}`} className="btn btn-dark h-10 px-4 text-sm">Host console</Link>}
          {me?.profileDone
            ? <Link href="/wins" className="btn btn-ghost h-10 px-4 text-sm">Your wins</Link>
            : <button className="btn violet h-10 px-4 text-sm" onClick={() => setJoinOpen(true)}>Join free</button>}
        </header>

        <div className="grid gap-4 lg:grid-cols-[260px_minmax(0,1fr)_340px]">
          {/* spot list */}
          <aside className={`glass order-3 rounded-[22px] p-3 lg:order-1 ${show.spots.length ? '' : 'hidden lg:block'}`}>
            <button className="flex w-full items-center justify-between text-left lg:pointer-events-none" onClick={() => setSpotsOpen((o) => !o)} aria-expanded={spotsOpen}>
              <span className="font-bold">Spot list</span>
              <span className="num text-xs font-semibold text-slate">{snap.taken.length} taken · {show.spots.length - snap.taken.length} open</span>
            </button>
            <ul className={`mt-3 grid grid-cols-4 gap-1.5 lg:grid-cols-3 ${spotsOpen ? '' : 'hidden lg:grid'}`}>
              {show.spots.map((s) => {
                const taken = snap.taken.includes(s.key);
                const now = item?.spotKey === s.key && item.status === 'live';
                const mine = snap.sold.some((x) => x.spotKey === s.key && x.mine);
                return (
                  <li key={s.key} title={s.name}
                    className={`num rounded-lg border py-1.5 text-center text-[11px] font-bold ${now ? 'border-gold bg-gold-soft' : mine ? 'border-violet bg-violet-soft text-violet' : taken ? 'border-transparent bg-ink/5 text-slate line-through' : 'border-ink/10 bg-card'}`}>
                    {s.key}
                  </li>
                );
              })}
            </ul>
            {show.spots.length > 0 && <p className={`mt-3 text-xs text-slate ${spotsOpen ? '' : 'hidden lg:block'}`}>Win a team and every card of that team from the box is yours.</p>}
          </aside>

          {/* stage + bid */}
          <section className="order-1 flex flex-col gap-3 lg:order-2">
            <div className="relative grid aspect-[4/3] place-items-center overflow-hidden rounded-[26px] border border-card/90 bg-[#060A18] shadow-[0_30px_70px_-40px_rgba(76,60,170,.6)] sm:aspect-[16/10]">
              {/* Until the host's camera is on: the studio, the box and the spot up now. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/img/site/studio.webp" alt="" className="absolute inset-0 h-full w-full object-cover opacity-80" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-ink/20" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/img/site/box-aurora.webp" alt="" className="float absolute bottom-[6%] left-[6%] w-[30%] max-w-[220px]" />
              {spot
                ? <div className="pop absolute right-[8%] top-1/2 grid aspect-[5/7] w-[26%] max-w-[190px] -translate-y-1/2 place-items-center rounded-2xl border-4 border-card/80 text-center font-bold text-white shadow-2xl" style={{ background: `linear-gradient(160deg,${spot.color},#16173A)` }}>
                    <span><span className="block text-[clamp(28px,4vw,52px)] leading-none">{spot.key}</span><span className="mt-1 block text-xs tracking-widest opacity-90 sm:text-sm">{spot.name.toUpperCase()}</span></span>
                  </div>
                : cover && /* eslint-disable-next-line @next/next/no-img-element */ <img src={cover} alt="" className="absolute right-[5%] top-1/2 w-[48%] -translate-y-1/2 rounded-2xl border-4 border-card/70 shadow-2xl" />}
              <WatchVideo showId={showId} live={show.status === 'live'} onPlaying={setVideoOn} onSetUp={setVideoSetUp} />
              {videoSetUp && !videoOn && show.status === 'live' && <span className="absolute left-3 top-3 rounded-full bg-card/85 px-2.5 py-1 text-xs font-semibold text-slate">Waiting for the host’s camera</span>}
              {show.status !== 'live' && (
                <div className="absolute inset-0 grid place-items-center bg-card/55 backdrop-blur-sm">
                  <p className="text-xl font-bold">{show.status === 'ended' ? 'This show has ended' : 'The show starts soon'}</p>
                </div>
              )}
            </div>

            <div className="frost rounded-[26px] p-4">
              {toast && (
                <div role={toast.kind === 'error' || toast.kind === 'outbid' ? 'alert' : 'status'}
                  className={`mb-3 rounded-xl px-3 py-2 text-sm font-semibold ${toast.kind === 'won' || toast.kind === 'giveaway' || toast.kind === 'info' ? 'pop bg-teal-soft text-teal-ink' : 'shake bg-lose-soft text-lose'}`}>
                  {toast.text}
                </div>
              )}
              {live ? (
                <div className="flex flex-wrap items-center gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold uppercase tracking-wider text-violet">Now selling</div>
                    <div className="truncate text-lg font-semibold">{live.name}</div>
                    <div className="text-sm text-slate">
                      {live.leaderName ? <>High bid · <b className={leading ? 'text-teal-ink' : 'text-ink'}>{leading ? 'you' : live.leaderName}</b></> : 'No bids yet'}
                      {leading && snap.myMaxCents ? <> · your max {usd(snap.myMaxCents)}</> : null}
                    </div>
                  </div>
                  <div key={live.currentCents ?? 'start'} className="num roll text-[44px] font-bold leading-none">{usd(live.currentCents ?? live.minNextCents ?? 0)}</div>
                  <div role="timer" aria-label={`${secs} seconds left`} className="relative h-[62px] w-[62px] shrink-0">
                    <svg width="62" height="62" viewBox="0 0 62 62" aria-hidden="true">
                      <circle cx="31" cy="31" r="26" stroke="rgba(91,69,240,.14)" strokeWidth="6" fill="none" />
                      <circle cx="31" cy="31" r="26" stroke={secs <= 5 ? 'var(--nb-warn)' : 'var(--nb-teal)'} strokeWidth="6" fill="none" strokeLinecap="round" strokeDasharray="163.4" strokeDashoffset={163.4 * (1 - pct)} transform="rotate(-90 31 31)" style={{ transition: 'stroke-dashoffset .25s linear' }} />
                    </svg>
                    <span className={`num absolute inset-0 grid place-items-center text-sm font-bold ${secs <= 5 ? 'text-warn' : 'text-teal'}`}>{clock(secs)}</span>
                  </div>
                  <div className="flex w-full gap-2">
                    <button className="btn btn-ghost h-14 px-4" onClick={() => setMaxOpen(true)} disabled={busy}>Max bid</button>
                    <button className="btn gold h-14 flex-1 text-lg font-bold" onClick={() => void placeBid()} disabled={busy || leading || secs === 0}>
                      {leading ? 'You lead' : `Bid ${usd(nextCents)}`}
                    </button>
                  </div>
                  {Date.now() - extendedAt < 1500 && <p className="pop w-full text-center text-xs font-semibold text-warn">Late bid · clock reset to 5 seconds</p>}
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="font-semibold">{item && item.status !== 'live' ? `${item.name} ${item.status === 'sold' ? `sold for ${usd(item.finalCents ?? 0)}${item.leaderName ? ` to ${item.leaderId === me?.id ? 'you' : item.leaderName}` : ''}` : 'did not sell'}` : 'Waiting for the next auction'}</div>
                    <div className="text-sm text-slate">The host starts each spot. Stay here, it updates by itself.</div>
                  </div>
                </div>
              )}
              <p className="mt-3 flex flex-wrap justify-between gap-2 text-xs text-slate">
                <span>{me?.hasCard ? `Paying with ${me.card} · charged once when the show ends` : 'Free to watch · you only pay for what you win'}</span>
                <span>18+ only</span>
              </p>
            </div>
          </section>

          {/* chat, giveaway, sold */}
          <aside className="order-2 flex flex-col gap-3 lg:order-3">
            {snap.giveaway && <GiveawayCard g={snap.giveaway} onEnter={() => act('giveaway:enter', { giveawayId: snap.giveaway!.id })} />}
            <Chat snap={snap} onSend={(text) => act('chat', { showId, text })} onReport={(chatId) => act('chat:report', { chatId })} />
            {snap.sold.length > 0 && (
              <div className="glass rounded-[22px] p-3">
                <div className="mb-2 font-bold">Sold this show</div>
                <ul className="flex max-h-48 flex-col gap-1 overflow-auto text-sm">
                  {snap.sold.map((s, i) => (
                    <li key={i} className="flex justify-between gap-2"><span className="truncate">{s.name} · <span className={s.mine ? 'font-semibold text-violet' : 'text-slate'}>{s.mine ? 'you' : s.buyer}</span></span><span className="num font-semibold">{usd(s.cents ?? 0)}</span></li>
                  ))}
                </ul>
              </div>
            )}
          </aside>
        </div>
      </div>

      {maxOpen && live && (
        <Sheet title="Set a max bid" onClose={() => setMaxOpen(false)}>
          <form onSubmit={placeMax} className="flex flex-col gap-3">
            <p className="text-sm text-slate">We bid for you, one step at a time, only as high as needed. Nobody sees your max.</p>
            <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Your max (USD)
              <input className="field num font-normal" inputMode="decimal" required value={maxValue} onChange={(e) => setMaxValue(e.target.value.replace(/[^\d.]/g, ''))} placeholder={String((nextCents / 100) * 2)} autoFocus />
            </label>
            <button className="btn gold h-[54px] font-bold" disabled={busy}>Set max</button>
          </form>
        </Sheet>
      )}

      {joinOpen && me !== undefined && (
        <Sheet title="" onClose={() => { setJoinOpen(false); setPending(null); }}>
          <JoinFlow start={{ signedIn: !!me, profileDone: !!me?.profileDone, hasCard: !!me?.hasCard }} needCard={needCard}
            returnTo={`/live/${show.slug}`} onDone={() => void joined()} />
        </Sheet>
      )}
    </div>
  );
}

function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    ref.current?.querySelector<HTMLElement>('input,button')?.focus();
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--nb-dim)] sm:items-center" onClick={onClose}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title || 'Join'} onClick={(e) => e.stopPropagation()}
        className="frost sheet relative w-full max-w-md rounded-t-[28px] p-5 pb-8 sm:rounded-[28px]">
        <button onClick={onClose} aria-label="Close" className="absolute right-3 top-3 grid h-10 w-10 place-items-center rounded-full bg-ink/5 text-lg">×</button>
        {title && <h2 className="mb-3 pr-10 text-xl font-bold">{title}</h2>}
        {children}
      </div>
    </div>
  );
}

function Chat({ snap, onSend, onReport }: { snap: Snapshot; onSend: (t: string) => Promise<Ack>; onReport: (id: string) => Promise<Ack> }) {
  const [text, setText] = useState('');
  const [reported, setReported] = useState<string[]>([]);
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [snap.chat.length]);
  return (
    <div className="glass flex flex-col rounded-[22px] p-3">
      <div className="mb-2 font-bold">Chat</div>
      <ul ref={list} aria-live="polite" className="flex h-56 flex-col gap-1.5 overflow-auto text-sm lg:h-72">
        {snap.chat.length === 0 && <li className="text-slate">Say hi to the host.</li>}
        {snap.chat.map((m, i) => (
          <li key={m.id ?? i} className="group flex items-start justify-between gap-2">
            <span><b className={m.host ? 'text-violet' : 'text-teal-ink'}>{m.host ? `Host · ${m.name}` : m.name}</b> {m.text}</span>
            {m.id && !m.host && m.name !== snap.me?.name && (
              reported.includes(m.id) ? <span className="shrink-0 text-xs text-slate">Reported</span>
                : <button aria-label={`Report message from ${m.name}`} title="Report" className="shrink-0 text-xs text-slate opacity-0 focus:opacity-100 group-hover:opacity-100"
                    onClick={async () => { const r = await onReport(m.id!); if (r.ok) setReported((x) => [...x, m.id!]); }}>Report</button>
            )}
          </li>
        ))}
      </ul>
      <form className="mt-2 flex gap-2" onSubmit={async (e) => { e.preventDefault(); const t = text.trim(); if (!t) return; const r = await onSend(t); if (r.ok) setText(''); }}>
        <label htmlFor="chat-in" className="sr-only">Chat message</label>
        <input id="chat-in" className="field h-11 flex-1 rounded-full" maxLength={200} value={text} onChange={(e) => setText(e.target.value)} placeholder="Say something…" autoComplete="off" />
        <button className="btn violet h-11 w-11 rounded-full p-0" aria-label="Send message">→</button>
      </form>
    </div>
  );
}

function GiveawayCard({ g, onEnter }: { g: NonNullable<Snapshot['giveaway']>; onEnter: () => Promise<Ack> }) {
  const [entered, setEntered] = useState(g.entered);
  useEffect(() => setEntered(g.entered), [g.entered, g.id]);
  return (
    <div className="glass rounded-[22px] p-3" style={{ background: 'linear-gradient(135deg,var(--nb-teal-soft),var(--nb-glass))' }}>
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold">Free giveaway</span>
        <span className="num text-xs font-semibold text-slate">{g.entrants} entered</span>
      </div>
      <p className="text-sm">{g.prize}</p>
      {g.status === 'open'
        ? <button className="btn btn-dark mt-2 h-11 w-full" disabled={entered} onClick={async () => { const r = await onEnter(); if (r.ok) setEntered(true); }}>{entered ? 'You’re in' : 'Enter free'}</button>
        : <p className="mt-2 text-sm">Winner: <b>{g.winnerName}</b> · <Link className="font-semibold text-violet" href={`/fair/${g.id}`}>check the draw</Link></p>}
    </div>
  );
}
