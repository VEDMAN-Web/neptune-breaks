import { Tip } from '@/components/Tip';
import { StripeButton } from '@/components/studio/StripeButton';
import { cols, rules } from '@/lib/db';
import { usd } from '@/lib/money';
import { requireSeller } from '@/server/studio';
import { stripeEnabled } from '@/server/payments';

export const metadata = { title: 'Payouts' };

export default async function StudioPayouts() {
  const seller = await requireSeller();
  const [list, r] = await Promise.all([(await cols()).payouts.find({ sellerId: seller._id }).sort({ createdAt: -1 }).limit(100).toArray(), rules()]);
  const label = { waiting: 'Waiting for delivery', ready: 'Sending soon', paid: 'Paid', held: 'On hold' } as const;
  const sum = (s: string[]) => list.filter((p) => s.includes(p.status)).reduce((a, p) => a + p.netCents - p.refundCents, 0);
  return (
    <div className="flex flex-col gap-4">
      <h1 className="flex items-center text-3xl font-bold tracking-tight">Payouts<Tip text={`For each paid order you get the total minus the ${r.feePercent}% platform fee and any refunds. Money is sent ${r.payoutHoldDays} days after delivery, unless the buyer reported a problem.`} /></h1>
      {stripeEnabled() && !seller.payoutsReady && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[22px] border-[1.5px] border-[#F3A6B4] bg-[#FFE8EC] p-5"><span className="font-semibold">Add your bank details with Stripe to get paid.</span><StripeButton label="Finish with Stripe" /></div>
      )}
      {!stripeEnabled() && <p className="rounded-xl border border-dashed border-violet/40 bg-white/60 p-3 text-sm text-slate">Test mode: payouts are recorded but no real money moves until Stripe keys are added.</p>}
      <div className="grid gap-3 sm:grid-cols-3">
        {([['Waiting for delivery', ['waiting']], ['Sending soon', ['ready']], ['Paid to you', ['paid']]] as const).map(([k, s]) => (
          <div key={k} className="glass rounded-[22px] p-5"><div className="text-sm font-semibold text-slate">{k}</div><div className="num mt-1 text-3xl font-bold">{usd(sum([...s]), { cents: true })}</div></div>
        ))}
      </div>
      <div className="glass overflow-x-auto rounded-[22px] p-2">
        <table className="w-full min-w-[620px] text-sm">
          <thead><tr className="text-left text-slate"><th className="p-3">Order</th><th className="p-3 text-right">Total</th><th className="p-3 text-right">Fee ({r.feePercent}%)</th><th className="p-3 text-right">Refunds</th><th className="p-3 text-right">You get</th><th className="p-3">Status</th></tr></thead>
          <tbody>{list.map((p) => (
            <tr key={String(p._id)} className="border-t border-ink/5"><td className="num p-3 font-semibold">{p.orderNumber}</td><td className="num p-3 text-right">{usd(p.grossCents, { cents: true })}</td><td className="num p-3 text-right">−{usd(p.feeCents, { cents: true })}</td><td className="num p-3 text-right">{p.refundCents ? `−${usd(p.refundCents, { cents: true })}` : '—'}</td><td className="num p-3 text-right font-bold">{usd(p.netCents - p.refundCents, { cents: true })}</td><td className="p-3">{label[p.status]}{p.status === 'ready' && p.availableAt ? ` · ${p.availableAt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}` : ''}</td></tr>
          ))}</tbody>
        </table>
        {list.length === 0 && <p className="p-4 text-slate">No payouts yet. They appear here when an order is paid.</p>}
      </div>
    </div>
  );
}
