'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Tip } from '@/components/Tip';

type R = { feePercent: number; shippingCents: number; newAccountLimitCents: number; antiSnipe: boolean; payoutHoldDays: number };

export function RulesForm({ init, updated }: { init: R; updated: string | null }) {
  const [f, setF] = useState({ fee: String(init.feePercent), ship: (init.shippingCents / 100).toFixed(2), limit: String(init.newAccountLimitCents / 100), anti: init.antiSnipe, hold: String(init.payoutHoldDays) });
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const router = useRouter();
  const row = 'flex flex-col gap-1.5 text-[13px] font-semibold';
  return (
    <form className="glass flex max-w-2xl flex-col gap-5 rounded-[22px] p-6" onSubmit={async (e) => {
      e.preventDefault();
      const body = { feePercent: Number(f.fee), shippingCents: Math.round(Number(f.ship) * 100), newAccountLimitCents: Math.round(Number(f.limit) * 100), antiSnipe: f.anti, payoutHoldDays: Number(f.hold) };
      const r = await fetch('/api/admin/rules', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then((x) => x.json());
      setMsg({ ok: r.ok, t: r.ok ? 'Saved. New orders use these rules.' : r.message }); router.refresh();
    }}>
      <label className={row}><span>Platform fee (%) <Tip text="Taken from each order’s item total before the seller is paid. Shipping is not charged a fee. Orders already paid keep the fee they had." /></span><input className="field num max-w-[160px] font-normal" inputMode="decimal" value={f.fee} onChange={(e) => setF({ ...f, fee: e.target.value.replace(/[^\d.]/g, '') })} /></label>
      <label className={row}><span>Shipping per box ($) <Tip text="One flat fee per seller per box. Store cards that ride in a show box ship free." /></span><input className="field num max-w-[160px] font-normal" inputMode="decimal" value={f.ship} onChange={(e) => setF({ ...f, ship: e.target.value.replace(/[^\d.]/g, '') })} /></label>
      <label className={row}><span>New-account limit ($) <Tip text="New buyers can have this much in wins and live bids until their first order is delivered. Protects sellers from people who win and never pay." /></span><input className="field num max-w-[160px] font-normal" inputMode="numeric" value={f.limit} onChange={(e) => setF({ ...f, limit: e.target.value.replace(/\D/g, '') })} /></label>
      <label className={row}><span>Days to wait before paying sellers <Tip text="Counted from delivery. Gives buyers time to report a damaged or wrong card before money leaves the platform." /></span><input className="field num max-w-[160px] font-normal" inputMode="numeric" value={f.hold} onChange={(e) => setF({ ...f, hold: e.target.value.replace(/\D/g, '') })} /></label>
      <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold">
        <input type="checkbox" className="h-5 w-5 accent-violet" checked={f.anti} onChange={(e) => setF({ ...f, anti: e.target.checked })} />
        Late bids reset the clock to 5 seconds <Tip text="Stops last-second sniping. Applies to new auctions. Sudden-death auctions never add time." />
      </label>
      <div className="flex items-center gap-3"><button className="btn gold h-12 px-8 font-bold">Save rules</button>{msg && <span role="status" className={`text-sm font-semibold ${msg.ok ? 'text-teal-ink' : 'text-lose'}`}>{msg.t}</span>}</div>
      {updated && <p className="text-xs text-slate">Last changed {updated}</p>}
    </form>
  );
}
