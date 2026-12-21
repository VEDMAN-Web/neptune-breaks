'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Tip } from '@/components/Tip';
import { PhotoPicker } from './PhotoPicker';

type Init = { id?: string; player: string; year: string; set: string; extra: string; sport: string; grade: string; price: string; description: string; photos: string[]; status: 'active' | 'draft' };
const SPORTS = ['Basketball', 'Football', 'Baseball', 'Soccer', 'Pokémon', 'Other'];
const GRADES = ['Raw', 'PSA 10', 'PSA 9', 'PSA 8', 'BGS 10', 'BGS 9.5', 'BGS 9', 'SGC 10', 'SGC 9.5', 'CGC 10', 'CGC 9.5'];

export function ListingForm({ init }: { init: Init }) {
  const [f, setF] = useState(init);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const router = useRouter();
  const label = 'flex flex-col gap-1.5 text-[13px] font-semibold';
  const set = (k: keyof Init) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  async function save(status: 'active' | 'draft') {
    setBusy(true); setErr('');
    const payload = { player: f.player, year: f.year, set: f.set, extra: f.extra, sport: f.sport, grade: f.grade, priceCents: Math.round(Number(f.price) * 100), description: f.description, photos: f.photos, status };
    const r = await fetch(f.id ? `/api/studio/listings/${f.id}` : '/api/studio/listings', { method: f.id ? 'PATCH' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }).then((x) => x.json());
    setBusy(false);
    if (!r.ok) return setErr(r.message);
    router.push('/studio/listings'); router.refresh();
  }
  async function remove() {
    if (!f.id || !confirm('Delete this card from your shop?')) return;
    const r = await fetch(`/api/studio/listings/${f.id}`, { method: 'DELETE' }).then((x) => x.json());
    if (!r.ok) return setErr(r.message);
    router.push('/studio/listings'); router.refresh();
  }
  const preview = `${f.year} ${f.set} ${f.player}${f.extra ? ` ${f.extra}` : ''}`.trim();

  return (
    <form onSubmit={(e) => { e.preventDefault(); void save('active'); }} className="flex flex-col gap-4">
      <section className="glass rounded-[22px] p-5">
        <PhotoPicker value={f.photos} onChange={(photos) => setF({ ...f, photos })} label="Photos (front first, then back and slab)" />
        <p className="mt-2 text-xs text-slate">Bright light, no glare, whole card in frame. Buyers can return cards that don’t match the photos.</p>
      </section>
      <section className="glass flex flex-col gap-4 rounded-[22px] p-5">
        <h2 className="text-lg font-bold">About the card</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={label}>Player<input className="field font-normal" value={f.player} onChange={set('player')} required maxLength={60} /></label>
          <label className={label}>Sport<select className="field font-normal" value={f.sport} onChange={set('sport')}>{SPORTS.map((s) => <option key={s}>{s}</option>)}</select></label>
          <label className={label}>Year<input className="field num font-normal" inputMode="numeric" value={f.year} onChange={set('year')} required maxLength={4} /></label>
          <label className={label}>Set<input className="field font-normal" value={f.set} onChange={set('set')} required maxLength={60} placeholder="e.g. Prizm" /></label>
          <label className={label}><span>Parallel, number, RC <Tip text="Anything that makes this copy special, e.g. Silver, /99, RC, Auto." /></span><input className="field font-normal" value={f.extra} onChange={set('extra')} maxLength={60} /></label>
          <label className={label}>Grade<select className="field font-normal" value={f.grade} onChange={set('grade')}>{GRADES.map((g) => <option key={g}>{g}</option>)}</select></label>
        </div>
        <p className="text-sm text-slate">Title buyers will see: <b className="text-ink">{preview || 'fill in the fields above'}</b></p>
        <label className={label}>Notes for buyers (optional)<textarea className="field h-24 py-3 font-normal" value={f.description} onChange={set('description')} maxLength={1000} placeholder="Centering, corners, where it came from…" /></label>
      </section>
      <section className="glass flex flex-col gap-3 rounded-[22px] p-5">
        <label className={`${label} max-w-xs`}><span>Price (USD) <Tip text="What the buyer pays for the card. Shipping is added at checkout. Lowering the price later alerts everyone watching it." /></span><input className="field num font-normal" inputMode="decimal" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value.replace(/[^\d.]/g, '') })} required /></label>
      </section>
      {err && <p role="alert" className="rounded-xl bg-lose-soft px-3 py-2 text-sm font-semibold text-lose">{err}</p>}
      <div className="flex flex-wrap gap-2">
        <button className="btn gold h-12 px-8 font-bold" disabled={busy}>{busy ? 'Saving…' : f.id && f.status === 'active' ? 'Save changes' : 'Put it on sale'}</button>
        <button type="button" className="btn btn-ghost h-12" disabled={busy} onClick={() => void save('draft')}>Save as draft</button>
        {f.id && <button type="button" className="btn h-12 text-lose" onClick={() => void remove()}>Delete</button>}
      </div>
    </form>
  );
}
