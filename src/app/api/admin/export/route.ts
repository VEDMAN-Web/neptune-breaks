import { currentUser } from '@/lib/auth';
import { cols } from '@/lib/db';

const cell = (v: unknown) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const money = (c: number) => (c / 100).toFixed(2);

/** CSV downloads for the bookkeeper: orders or payouts in a date range (?type=orders|payouts&from=YYYY-MM-DD&to=YYYY-MM-DD). */
export async function GET(req: Request) {
  if ((await currentUser())?.role !== 'admin') return new Response('Admins only', { status: 403 });
  const url = new URL(req.url);
  const type = url.searchParams.get('type') === 'payouts' ? 'payouts' : 'orders';
  const from = new Date(url.searchParams.get('from') || '2000-01-01');
  const to = new Date(url.searchParams.get('to') || '2100-01-01'); to.setUTCHours(23, 59, 59, 999);
  const c = await cols();
  const sellers = new Map((await c.sellers.find().toArray()).map((s) => [String(s._id), s.name]));
  let rows: unknown[][];
  if (type === 'orders') {
    const list = await c.orders.find({ createdAt: { $gte: from, $lte: to } }).sort({ createdAt: 1 }).toArray();
    rows = [['date', 'order', 'kind', 'seller', 'status', 'items', 'shipping', 'total', 'payment_ref'], ...list.map((o) => [o.createdAt.toISOString().slice(0, 10), o.number, o.kind ?? 'show', sellers.get(String(o.sellerId)), o.status, money(o.itemsCents), money(o.shippingCents), money(o.totalCents), o.paymentRef])];
  } else {
    const list = await c.payouts.find({ createdAt: { $gte: from, $lte: to } }).sort({ createdAt: 1 }).toArray();
    rows = [['date', 'order', 'seller', 'gross', 'fee', 'refunds', 'net', 'status', 'paid_at', 'transfer_ref'], ...list.map((p) => [p.createdAt.toISOString().slice(0, 10), p.orderNumber, sellers.get(String(p.sellerId)), money(p.grossCents), money(p.feeCents), money(p.refundCents), money(p.netCents - p.refundCents), p.status, p.paidAt?.toISOString().slice(0, 10), p.transferId])];
  }
  const csv = rows.map((r) => r.map(cell).join(',')).join('\n');
  return new Response(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="neptune-${type}.csv"` } });
}
