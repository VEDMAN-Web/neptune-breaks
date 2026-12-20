'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

const RULES = [
  'I only sell real, authentic cards I own, and show every pull on camera.',
  'No paid random spots, mystery prizes or paid spins. Giveaways are always free.',
  'I ship within 3 business days and add tracking to every order.',
  'I never bid in my own shows or ask friends to.',
];

export function ApplyForm({ stripeOn, payoutsReady, initial }: { stripeOn: boolean; payoutsReady: boolean; initial: { businessName: string; city: string; bio: string; links: string; experience: string } }) {
  const [f, setF] = useState(initial);
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const router = useRouter();
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const label = 'flex flex-col gap-1.5 text-[13px] font-semibold';

  async function stripe() {
    setBusy(true);
    const r = await fetch('/api/sell/stripe', { method: 'POST' }).then((x) => x.json());
    if (r.url) window.location.href = r.url; else { setBusy(false); setErr(r.message ?? 'Could not open Stripe'); }
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr('');
    const r = await fetch('/api/sell/apply', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, agree }) }).then((x) => x.json());
    setBusy(false);
    if (!r.ok) return setErr(r.message);
    router.refresh();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <fieldset className="glass flex flex-col gap-4 rounded-[24px] p-6">
        <legend className="sr-only">Your shop</legend>
        <h2 className="text-xl font-bold">1 · Your shop</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={label}>Shop name<input className="field font-normal" value={f.businessName} onChange={set('businessName')} maxLength={60} required placeholder="e.g. Coastline Cards" /></label>
          <label className={label}>City and state<input className="field font-normal" value={f.city} onChange={set('city')} maxLength={60} required placeholder="e.g. San Diego, CA" /></label>
        </div>
        <label className={label}>What do you sell?<textarea className="field h-24 py-3 font-normal" value={f.bio} onChange={set('bio')} maxLength={400} required placeholder="Team breaks, graded rookies, vintage baseball…" /></label>
        <label className={label}>Where can we see your work? (optional)<input className="field font-normal" value={f.links} onChange={set('links')} maxLength={300} placeholder="Instagram, eBay store, Whatnot shop…" /></label>
        <label className={label}>How long have you been breaking or selling? (optional)<textarea className="field h-20 py-3 font-normal" value={f.experience} onChange={set('experience')} maxLength={600} /></label>
      </fieldset>

      <section className="glass flex flex-col gap-3 rounded-[24px] p-6">
        <h2 className="text-xl font-bold">2 · ID and bank, with Stripe</h2>
        <p className="text-sm text-slate">Stripe checks your identity and keeps your bank details. We never see them. You get paid after each order is delivered.</p>
        {!stripeOn ? <p className="rounded-xl border border-dashed border-violet/40 bg-white/60 p-3 text-sm text-slate">Test mode (no Stripe keys yet): this step is skipped and payouts are recorded without real money.</p>
          : payoutsReady ? <p className="rounded-xl bg-[#DDF6EF] p-3 text-sm font-semibold text-teal-ink">✓ Stripe is set up</p>
          : <button type="button" className="btn btn-dark h-12 w-fit px-6" onClick={() => void stripe()} disabled={busy}>Verify with Stripe</button>}
      </section>

      <section className="glass flex flex-col gap-3 rounded-[24px] p-6">
        <h2 className="text-xl font-bold">3 · Seller rules</h2>
        <ul className="flex flex-col gap-2 text-sm">{RULES.map((r) => <li key={r} className="flex gap-2"><span className="text-teal-ink">✓</span>{r}</li>)}</ul>
        <label className="flex cursor-pointer items-start gap-2.5 rounded-[14px] border border-ink/10 bg-white p-3 text-sm">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-violet" />I agree to the seller rules and the platform fee shown in my seller studio.
        </label>
      </section>
      {err && <p role="alert" className="rounded-xl bg-[#FDE7E5] px-3 py-2 text-sm font-semibold text-lose">{err}</p>}
      <button className="btn gold h-14 w-full text-lg font-bold sm:w-fit sm:px-10" disabled={busy || !agree || (stripeOn && !payoutsReady)}>{busy ? 'Sending…' : 'Send application'}</button>
    </form>
  );
}
