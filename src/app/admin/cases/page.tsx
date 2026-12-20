import { Tip } from '@/components/Tip';
import { CaseActions } from '@/components/studio/CaseActions';
import { cols } from '@/lib/db';
import { requireAdmin } from '@/server/studio';

export const metadata = { title: 'Problems' };
const REASON: Record<string, string> = { damaged: 'Damaged', wrong_item: 'Wrong card', missing_item: 'Missing card', not_arrived: 'Not arrived', other: 'Something else' };

export default async function AdminCases() {
  await requireAdmin();
  const c = await cols();
  const cases = await c.cases.find({ status: { $in: ['open', 'seller_replied'] } }).sort({ escalated: -1, replyBy: 1 }).limit(80).toArray();
  const [orders, sellers] = await Promise.all([
    c.orders.find({ _id: { $in: cases.map((k) => k.orderId) } }).toArray().then((l) => new Map(l.map((o) => [String(o._id), o]))),
    c.sellers.find({ _id: { $in: cases.map((k) => k.sellerId) } }).toArray().then((l) => new Map(l.map((s) => [String(s._id), s.name]))),
  ]);
  return (
    <div className="flex flex-col gap-4">
      <h1 className="flex items-center text-3xl font-bold tracking-tight">Problems<Tip text="Open problem reports from buyers. Red ones passed the seller’s 2-day reply window. You can reply, refund (from the platform’s Stripe balance) or close." /></h1>
      {cases.length === 0 && <p className="glass rounded-[22px] p-6 text-slate">No open problems.</p>}
      {cases.map((k) => {
        const o = orders.get(String(k.orderId));
        const late = k.replyBy < new Date() && k.status === 'open';
        return (
          <article key={String(k._id)} className={`glass flex flex-col gap-3 rounded-[22px] p-5 ${late ? 'ring-2 ring-lose' : ''}`}>
            <div className="flex flex-wrap justify-between gap-2"><span><b className="num">{o?.number}</b> · {REASON[k.reason]} · {sellers.get(String(k.sellerId))}</span>{late && <span className="rounded-full bg-lose px-3 py-1 text-xs font-bold text-white">Seller did not reply</span>}</div>
            {k.messages.map((m, i) => <p key={i} className="rounded-xl bg-white/70 p-3 text-sm"><b className="capitalize">{m.from}:</b> {m.text}</p>)}
            {o && <CaseActions id={String(k._id)} totalCents={o.totalCents} />}
          </article>
        );
      })}
    </div>
  );
}
