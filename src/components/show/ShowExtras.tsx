'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

export function Countdown({ to }: { to: string }) {
  const target = new Date(to).getTime();
  // Starts empty and fills in after the page loads, so the server and browser render the same thing.
  const [left, setLeft] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setLeft(Math.max(0, target - Date.now()));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [target]);
  const s = Math.floor((left ?? 0) / 1000);
  const parts: Array<[number, string]> = [[Math.floor(s / 86400), 'days'], [Math.floor((s % 86400) / 3600), 'hrs'], [Math.floor((s % 3600) / 60), 'min'], [s % 60, 'sec']];
  return (
    <div role="timer" aria-label={`Starts in ${parts[0][0]} days ${parts[1][0]} hours ${parts[2][0]} minutes`} className="flex gap-2.5">
      {parts.map(([v, l]) => (
        <div key={l} className="glass flex w-[64px] flex-col items-center rounded-[18px] bg-white/75 py-2.5 sm:w-[74px]">
          <span className="num text-[26px] font-bold leading-tight sm:text-[30px]">{left === null ? '--' : String(v).padStart(2, '0')}</span>
          <span className="text-xs font-semibold uppercase tracking-wider text-slate">{l}</span>
        </div>
      ))}
    </div>
  );
}

export function CopyLink({ path }: { path: string }) {
  const [done, setDone] = useState(false);
  return (
    <button className="btn glass h-14 rounded-[18px] px-5" onClick={async () => {
      try { await navigator.clipboard.writeText(window.location.origin + path); } catch { /* clipboard blocked */ }
      setDone(true); setTimeout(() => setDone(false), 1800);
    }}>{done ? 'Link copied' : 'Copy link'}</button>
  );
}

type Spot = { key: string; name: string; color: string };
export function StarTeams({ showId, spots, initial, taken, returnTo }: { showId: string; spots: Spot[]; initial: string[]; taken: string[]; returnTo: string }) {
  const [stars, setStars] = useState(initial);
  const [tab, setTab] = useState<'all' | 'starred'>('all');
  const router = useRouter();
  const list = tab === 'starred' ? spots.filter((s) => stars.includes(s.key)) : spots;
  async function toggle(key: string) {
    const r = await fetch(`/api/shows/${showId}/star`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key }) });
    if (r.status === 401) return router.push(`/join?next=${encodeURIComponent(returnTo)}`);
    const j = await r.json(); if (j.ok) setStars(j.stars);
  }
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 className="text-3xl font-bold tracking-tight">Pick your team</h2>
        <div role="group" aria-label="Filter teams" className="flex gap-1.5 rounded-[14px] bg-white/70 p-1">
          {(['all', 'starred'] as const).map((k) => (
            <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)} className={`h-10 rounded-[11px] px-3.5 text-sm font-semibold ${tab === k ? 'bg-ink text-white' : 'text-slate'}`}>
              {k === 'all' ? `All ${spots.length}` : `Starred · ${stars.length}`}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-3">
        {list.map((s) => {
          const on = stars.includes(s.key);
          const gone = taken.includes(s.key);
          return (
            <button key={s.key} onClick={() => toggle(s.key)} aria-pressed={on} disabled={gone}
              className={`lift flex items-center gap-3 rounded-[18px] border-[1.5px] p-3.5 text-left disabled:opacity-50 ${on ? 'border-teal bg-[#DDF6EF]' : 'border-white/90 bg-white/65'}`}>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-[13px] font-bold text-white" style={{ background: s.color }}>{s.key}</span>
              <span className="flex min-w-0 flex-1 flex-col"><span className="truncate font-semibold">{s.name}</span><span className={`text-xs font-semibold ${gone ? 'text-slate' : on ? 'text-teal-ink' : 'text-slate'}`}>{gone ? 'Sold' : on ? 'Starred' : 'Opens live'}</span></span>
              <span aria-hidden className={on ? 'text-[#F0B23E]' : 'text-ink/25'}>★</span>
            </button>
          );
        })}
        {list.length === 0 && <p className="text-slate">Star the teams you’re after, so you’re ready when they come up.</p>}
      </div>
      <p className="text-sm text-slate">Star the teams you’re after, so you’re ready when they come up.</p>
    </section>
  );
}
