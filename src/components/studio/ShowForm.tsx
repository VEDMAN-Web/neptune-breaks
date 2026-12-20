'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Tip } from '@/components/Tip';
import { PhotoPicker } from './PhotoPicker';

type Init = { id?: string; title: string; format: 'team' | 'singles'; startsAt: string; boxNote: string; preset: string; customSpots: string; cover: string | null; spotCount: number };
const COVERS = ['/img/shows/prizm-hobby-break-3.webp', '/img/shows/select-football-6-boxes.webp', '/img/shows/chrome-basketball-case.webp', '/img/shows/sunday-giveaway-stream.webp'];

/** Turns a value from <input type="datetime-local"> (the seller's own clock) into an exact time. */
const toIso = (local: string) => new Date(local).toISOString();

export function ShowForm({ init }: { init: Init }) {
  const [f, setF] = useState({ ...init, startsAt: '' });
  // init.startsAt is an exact time; show it on the seller's own clock (only the browser knows their time zone).
  useEffect(() => { const d = new Date(init.startsAt); setF((x) => ({ ...x, startsAt: new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16) })); }, [init.startsAt]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const router = useRouter();
  const label = 'flex flex-col gap-1.5 text-[13px] font-semibold';
  const set = <K extends keyof Init>(k: K, v: Init[K]) => setF((x) => ({ ...x, [k]: v }));

  async function save(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr('');
    const payload = { title: f.title, format: f.format, startsAt: toIso(f.startsAt), boxNote: f.boxNote, preset: f.format === 'singles' ? 'none' : f.preset, customSpots: f.customSpots, cover: f.cover };
    const r = await fetch(f.id ? `/api/studio/shows/${f.id}` : '/api/studio/shows', { method: f.id ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }).then((x) => x.json());
    setBusy(false);
    if (!r.ok) return setErr(r.message);
    router.push('/studio/shows'); router.refresh();
  }
  async function remove() {
    if (!f.id || !confirm('Delete this show? People with reminders will lose them.')) return;
    const r = await fetch(`/api/studio/shows/${f.id}`, { method: 'DELETE' }).then((x) => x.json());
    if (!r.ok) return setErr(r.message);
    router.push('/studio/shows'); router.refresh();
  }

  return (
    <form onSubmit={save} className="flex flex-col gap-4">
      <section className="glass flex flex-col gap-4 rounded-[22px] p-5">
        <h2 className="text-lg font-bold">Basics</h2>
        <label className={label}>Show title<input className="field font-normal" value={f.title} onChange={(e) => set('title', e.target.value)} maxLength={80} required placeholder="e.g. 2025 Prizm Hobby, team break #4" /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={label}><span>Starts at <Tip text="Use your own local time. Buyers see it in their time zone." /></span><input type="datetime-local" className="field font-normal" value={f.startsAt} onChange={(e) => set('startsAt', e.target.value)} required /></label>
          <label className={label}><span>What’s in the box <Tip text="Shown on the show page, e.g. 12 packs per box, 1 auto per box." /></span><input className="field font-normal" value={f.boxNote} onChange={(e) => set('boxNote', e.target.value)} maxLength={160} /></label>
        </div>
      </section>
      <section className="glass flex flex-col gap-4 rounded-[22px] p-5">
        <h2 className="text-lg font-bold">Format <Tip text="Team break: buyers bid on team spots and get every card of that team. Singles: you auction cards one by one." /></h2>
        <div role="radiogroup" className="grid gap-3 sm:grid-cols-2">
          {([['team', 'Team break', 'Buyers bid on team spots'], ['singles', 'Singles & giveaways', 'Auction cards one at a time']] as const).map(([k, t, sub]) => (
            <button type="button" role="radio" aria-checked={f.format === k} key={k} onClick={() => set('format', k)} className={`rounded-2xl border-2 p-4 text-left ${f.format === k ? 'border-violet bg-violet-soft' : 'border-ink/10 bg-card'}`}><b>{t}</b><br /><span className="text-sm text-slate">{sub}</span></button>
          ))}
        </div>
        <p className="text-xs text-slate">Paid random spots are not allowed. Every buyer picks the exact spot they bid on.</p>
        {f.format === 'team' && (
          <>
            <label className={label}>Spot list
              <select className="field font-normal" value={f.preset} onChange={(e) => set('preset', e.target.value)}>
                {f.id && <option value="none">Keep current list ({f.spotCount} spots)</option>}
                <option value="football">Football · 32 teams</option><option value="basketball">Basketball · 30 teams</option><option value="baseball">Baseball · 30 teams</option><option value="custom">Type my own</option>
              </select>
            </label>
            {f.preset === 'custom' && <label className={label}><span>One spot per line <Tip text="Optional short code first, e.g. “DAL Dallas”. Up to 60 spots." /></span><textarea className="field h-40 py-3 font-normal" value={f.customSpots} onChange={(e) => set('customSpots', e.target.value)} placeholder={'Dallas\nDenver\nDetroit'} /></label>}
          </>
        )}
      </section>
      <section className="glass rounded-[22px] p-5">
        <PhotoPicker label="Cover photo" max={1} value={f.cover ? [f.cover] : []} onChange={(v) => set('cover', v[0] ?? null)} presets={COVERS} />
      </section>
      {err && <p role="alert" className="rounded-xl bg-lose-soft px-3 py-2 text-sm font-semibold text-lose">{err}</p>}
      <div className="flex flex-wrap gap-2">
        <button className="btn gold h-12 px-8 font-bold" disabled={busy}>{busy ? 'Saving…' : f.id ? 'Save changes' : 'Schedule show'}</button>
        {f.id && <button type="button" className="btn h-12 text-lose" onClick={() => void remove()}>Delete show</button>}
      </div>
    </form>
  );
}
