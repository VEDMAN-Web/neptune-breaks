import { Tip } from '@/components/Tip';
import { cols } from '@/lib/db';
import { usd } from '@/lib/money';
import { requireAdmin } from '@/server/studio';

export const metadata = { title: 'Money & QuickBooks' };

export default async function Money() {
  await requireAdmin();
  const c = await cols();
  const totals = await c.payouts.aggregate<{ _id: string; net: number; fee: number }>([{ $group: { _id: '$status', net: { $sum: { $subtract: ['$netCents', '$refundCents'] } }, fee: { $sum: '$feeCents' } } }]).toArray();
  const t = (s: string) => totals.find((x) => x._id === s);
  const today = new Date().toISOString().slice(0, 10);
  const monthStart = today.slice(0, 8) + '01';
  return (
    <div className="flex flex-col gap-5">
      <h1 className="text-3xl font-bold tracking-tight">Money &amp; QuickBooks</h1>
      <div className="grid gap-3 sm:grid-cols-3">
        {([['Owed to sellers, waiting for delivery', t('waiting')?.net ?? 0, 'Paid orders not delivered yet.'], ['Owed to sellers, sending soon', t('ready')?.net ?? 0, 'Delivered orders inside the waiting period.'], ['Paid out to sellers', t('paid')?.net ?? 0, 'Already sent to sellers’ banks through Stripe.']] as const).map(([k, v, tip]) => (
          <div key={k} className="glass rounded-[22px] p-5"><div className="flex items-center text-sm font-semibold text-slate">{k}<Tip text={tip} /></div><div className="num mt-1 text-3xl font-bold">{usd(v, { cents: true })}</div></div>
        ))}
      </div>
      <section className="glass flex flex-col gap-3 rounded-[22px] p-6">
        <h2 className="flex items-center text-lg font-bold">Downloads for your bookkeeper<Tip text="CSV files that open in Excel or Google Sheets, and import into QuickBooks." /></h2>
        <div className="flex flex-wrap gap-2">
          <a className="btn btn-dark h-11 px-5" href={`/api/admin/export?type=orders&from=${monthStart}&to=${today}`}>Orders this month (CSV)</a>
          <a className="btn btn-ghost h-11 px-5" href={`/api/admin/export?type=payouts&from=${monthStart}&to=${today}`}>Payouts this month (CSV)</a>
          <a className="btn btn-ghost h-11 px-5" href="/api/admin/export?type=orders">All orders (CSV)</a>
        </div>
      </section>
      <section className="glass flex flex-col gap-3 rounded-[22px] p-6">
        <h2 className="text-lg font-bold">QuickBooks</h2>
        <p className="text-sm text-slate">Open your books in QuickBooks Online. Profit and loss and the transaction list are there.</p>
        <div className="flex flex-wrap gap-2">
          <a className="btn btn-ghost h-11 px-5" href="https://qbo.intuit.com/app/reportv2?token=PANDL" target="_blank" rel="noreferrer">Profit &amp; loss ↗</a>
          <a className="btn btn-ghost h-11 px-5" href="https://qbo.intuit.com/app/transactions" target="_blank" rel="noreferrer">Transactions ↗</a>
        </div>
      </section>
    </div>
  );
}
