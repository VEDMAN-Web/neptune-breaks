import { Tip } from '@/components/Tip';
import { CaseActions } from '@/components/studio/CaseActions';
import { cols } from '@/lib/db';
import { requireSeller } from '@/server/studio';

export const metadata = { title: 'Problems' };
const REASON: Record<string, string> = { damaged: 'Damaged', wrong_item: 'Wrong card', missing_item: 'Missing card', not_arrived: 'Not arrived', other: 'Something else' };

export default async function StudioCases() {
  const seller = await requireSeller();
  const c = await cols();
  const cases = await c.cases.find({ sellerId: seller._id }).sort({ status: 1, createdAt: -1 }).limit(60).toArray();
  const orders = new Map((await c.orders.find({ _id: { $in: cases.map((k) => k.orderId) } }).toArray()).map((o) => [String(o._id), o]));
  return (
    <div className="flex flex-col gap-4">
      <h1 className="flex items-center text-3xl font-bold tracking-tight">Problems<Tip text="Buyers report problems from their order page. Reply within 2 days or an admin steps in. Money for that order is held until it’s closed." /></h1>
      {cases.length === 0 && <p className="glass rounded-[22px] p-6 text-slate">No problems reported. Nice.</p>}
      {cases.map((k) => {
        const o = orders.get(String(k.orderId));
        const open = k.status === 'open' || k.status === 'seller_replied';
        return (
          <article key={String(k._id)} className="glass flex flex-col gap-3 rounded-[22px] p-5">
            <div className="flex flex-wrap justify-between gap-2"><span><b className="num">{o?.number}</b> · {REASON[k.reason]}</span><span className={`rounded-full px-3 py-1 text-xs font-bold ${open ? 'bg-[#FFE8EC] text-lose' : 'bg-ink/5'}`}>{open ? `Reply by ${k.replyBy.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}` : k.status}</span></div>
            {k.messages.map((m, i) => <p key={i} className="rounded-xl bg-white/70 p-3 text-sm"><b className="capitalize">{m.from}:</b> {m.text}</p>)}
            {open && o && <CaseActions id={String(k._id)} totalCents={o.totalCents} />}
          </article>
        );
      })}
    </div>
  );
}
