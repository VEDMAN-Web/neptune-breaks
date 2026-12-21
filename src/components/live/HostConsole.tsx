'use client';
import Link from 'next/link';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useEffect, useState } from 'react';
import { useShow } from '@/lib/useShow';
import { usd } from '@/lib/money';
import { clock } from '@/lib/clock';
import { Logo } from '@/components/Logo';
import { HostCamera } from './Video';

/** What the host uses during a show: go live, start each spot, run giveaways, end the show. */
export function HostConsole({ showId }: { showId: string }) {
  const { snap, viewers, connected, emit, now } = useShow(showId);
  const [, tick] = useState(0);
  const [spotKey, setSpotKey] = useState('');
  const [name, setName] = useState('');
  const [start, setStart] = useState('1');
  const [seconds, setSeconds] = useState('15');
  const [type, setType] = useState<'standard' | 'sudden_death'>('standard');
  const [prize, setPrize] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => { const t = setInterval(() => tick((x) => x + 1), 250); return () => clearInterval(t); }, []);

  if (!snap?.show) return <div className="grid min-h-screen place-items-center text-slate">{connected ? 'Loading…' : 'Connecting…'}</div>;
  const { show, item } = snap;
  if (!show.canHost) return <div className="grid min-h-screen place-items-center">Only this show’s host can open the console. <Link className="font-semibold text-violet" href="/">Go home</Link></div>;

  const live = item?.status === 'live' ? item : null;
  const secs = live ? Math.max(0, Math.ceil((live.endsAt - now()) / 1000)) : 0;
  const open = show.spots.filter((s) => !snap.taken.includes(s.key));

  async function run(event: string, data: Record<string, unknown>, done?: string) {
    setBusy(true);
    const r = await emit(event, { showId, ...data });
    setBusy(false);
    setMsg(r.ok ? (done ? { ok: true, text: done } : null) : { ok: false, text: r.message ?? 'That did not work' });
    return r;
  }

  const startAuction = async (e: React.FormEvent) => {
    e.preventDefault();
    const r = await run('host:start', { spotKey: spotKey || undefined, name: spotKey ? undefined : name, startCents: Math.round(Number(start) * 100), seconds: Number(seconds), auctionType: type });
    if (r.ok) { setSpotKey(''); setName(''); }
  };

  return (
    <div className="mx-auto flex max-w-[1200px] flex-col gap-4 px-3 py-3 sm:px-5">
      <header className="glass flex flex-wrap items-center gap-3 rounded-[20px] px-4 py-2.5">
        <Logo />
        <span className="flex-1 truncate font-semibold">Host console · {show.title}</span>
        <span className="num text-sm text-slate">{viewers} watching</span>
        <ThemeToggle />
        <Link href={`/live/${show.slug}`} className="btn btn-ghost h-10 text-sm">Viewer page</Link>
      </header>

      {msg && <p role={msg.ok ? 'status' : 'alert'} className={`pop rounded-xl px-3 py-2 text-sm font-semibold ${msg.ok ? 'bg-teal-soft text-teal-ink' : 'bg-lose-soft text-lose'}`}>{msg.text}</p>}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex flex-col gap-4">
          <section className="glass flex flex-wrap items-center justify-between gap-3 rounded-[22px] p-4">
            <div>
              <div className="text-sm text-slate">Show status</div>
              <div className="text-xl font-bold capitalize">{show.status}</div>
            </div>
            {show.status === 'scheduled' && <button className="btn gold h-12 px-6 font-bold" disabled={busy} onClick={() => run('host:go-live', {}, 'You are live')}>Go live</button>}
            {show.status === 'live' && <button className="btn h-12 bg-lose px-5 font-bold text-white" disabled={busy || !!live}
              onClick={() => { if (confirm('End the show and charge every buyer now?')) void run('host:end-show', {}).then((r) => r.ok && setMsg({ ok: true, text: `Show ended. ${r.paid}/${r.orders} buyers paid. Anyone whose card failed has 24 hours to fix it.` })); }}>
              End show &amp; charge buyers</button>}
          </section>

          <section className="glass rounded-[22px] p-4">
            <h2 className="mb-3 text-lg font-bold">Now selling</h2>
            {live ? (
              <div className="flex flex-wrap items-center gap-4">
                <div className="min-w-0 flex-1"><div className="font-semibold">{live.name}</div><div className="text-sm text-slate">{live.bidCount} bids · high bid {live.leaderName ?? 'none yet'}</div></div>
                <div className="num text-4xl font-bold">{usd(live.currentCents ?? live.minNextCents ?? 0)}</div>
                <div className={`num text-2xl font-bold ${secs <= 5 ? 'text-warn' : 'text-teal'}`}>{clock(secs)}</div>
              </div>
            ) : <p className="text-slate">{item ? `Last: ${item.name} · ${item.status === 'sold' ? `sold ${usd(item.finalCents ?? 0)} to ${item.leaderName}` : 'no bids'}` : 'Nothing yet. Start the first spot below.'}</p>}
          </section>

          <form onSubmit={startAuction} className="glass flex flex-col gap-3 rounded-[22px] p-4">
            <h2 className="text-lg font-bold">Start the next auction</h2>
            {show.spots.length > 0 && (
              <fieldset>
                <legend className="mb-2 text-[13px] font-semibold">Team spot ({open.length} open)</legend>
                <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-8">
                  {show.spots.map((s) => {
                    const taken = snap.taken.includes(s.key);
                    return (
                      <button type="button" key={s.key} disabled={taken} aria-pressed={spotKey === s.key} title={s.name}
                        onClick={() => setSpotKey(spotKey === s.key ? '' : s.key)}
                        className={`num h-10 rounded-lg border text-xs font-bold ${spotKey === s.key ? 'border-ink bg-ink text-paper' : taken ? 'bg-ink/5 text-slate line-through' : 'border-ink/10 bg-card'}`}>{s.key}</button>
                    );
                  })}
                </div>
              </fieldset>
            )}
            {!spotKey && (
              <label className="flex flex-col gap-1.5 text-[13px] font-semibold">{show.spots.length ? 'Or a single card' : 'Card name'}
                <input className="field font-normal" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Kim Optic Holo Auto, PSA 9" maxLength={80} />
              </label>
            )}
            <div className="grid grid-cols-3 gap-3">
              <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Start ($)<input className="field num font-normal" inputMode="decimal" value={start} onChange={(e) => setStart(e.target.value.replace(/[^\d.]/g, ''))} /></label>
              <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Seconds<input className="field num font-normal" inputMode="numeric" value={seconds} onChange={(e) => setSeconds(e.target.value.replace(/\D/g, ''))} /></label>
              <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Type
                <select className="field font-normal" value={type} onChange={(e) => setType(e.target.value as 'standard' | 'sudden_death')}>
                  <option value="standard">Standard</option><option value="sudden_death">Sudden death</option>
                </select>
              </label>
            </div>
            <button className="btn gold h-12 font-bold" disabled={busy || show.status !== 'live' || !!live || (!spotKey && !name.trim())}>
              {show.status !== 'live' ? 'Go live first' : live ? 'Wait for the current auction' : 'Start auction'}
            </button>
          </form>
        </div>

        <div className="flex flex-col gap-4">
          <HostCamera showId={showId} />
          <section className="glass flex flex-col gap-3 rounded-[22px] p-4">
            <h2 className="text-lg font-bold">Free giveaway</h2>
            {snap.giveaway?.status === 'open' ? (
              <>
                <p className="text-sm">{snap.giveaway.prize} · <b className="num">{snap.giveaway.entrants}</b> entered</p>
                <button className="btn btn-dark h-11" disabled={busy} onClick={() => run('host:giveaway:draw', { giveawayId: snap.giveaway!.id }, 'Winner drawn')}>Draw winner</button>
              </>
            ) : (
              <form className="flex flex-col gap-2" onSubmit={async (e) => { e.preventDefault(); const r = await run('host:giveaway:open', { prize }, 'Giveaway open'); if (r.ok) setPrize(''); }}>
                {snap.giveaway && <p className="text-sm">Last winner: <b>{snap.giveaway.winnerName}</b> · <Link className="font-semibold text-violet" href={`/fair/${snap.giveaway.id}`}>proof</Link></p>}
                <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Prize<input className="field font-normal" value={prize} onChange={(e) => setPrize(e.target.value)} placeholder="e.g. 1 pack of Prizm" maxLength={80} /></label>
                <button className="btn btn-dark h-11" disabled={busy || !prize.trim() || show.status !== 'live'}>Open giveaway</button>
              </form>
            )}
            <p className="text-xs text-slate">Free to enter. The draw is provably fair, and anyone can check it.</p>
          </section>
          <section className="glass rounded-[22px] p-4">
            <h2 className="mb-2 text-lg font-bold">Chat</h2>
            <ul className="flex max-h-64 flex-col gap-1.5 overflow-auto text-sm">
              {snap.chat.length === 0 && <li className="text-slate">No messages yet.</li>}
              {snap.chat.map((m, i) => (
                <li key={m.id ?? i} className="flex items-start justify-between gap-2">
                  <span><b className={m.host ? 'text-violet' : 'text-teal-ink'}>{m.name}</b> {m.text}</span>
                  {m.id && !m.host && (
                    <span className="flex shrink-0 gap-1">
                      <button className="rounded-md bg-ink/5 px-2 py-0.5 text-xs font-semibold" onClick={() => run('host:chat:remove', { chatId: m.id, mute: false }, 'Message removed')}>Remove</button>
                      <button className="rounded-md bg-lose-soft px-2 py-0.5 text-xs font-semibold text-lose" onClick={() => run('host:chat:remove', { chatId: m.id, mute: true }, `Removed and muted ${m.name}`)}>Mute</button>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </section>
          <section className="glass rounded-[22px] p-4">
            <h2 className="mb-2 text-lg font-bold">Sold this show</h2>
            {snap.sold.length === 0 ? <p className="text-sm text-slate">Nothing sold yet.</p> : (
              <ul className="flex flex-col gap-1 text-sm">{snap.sold.map((s, i) => <li key={i} className="flex justify-between gap-2"><span className="truncate">{s.name} · {s.buyer}</span><span className="num font-semibold">{usd(s.cents ?? 0)}</span></li>)}</ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
