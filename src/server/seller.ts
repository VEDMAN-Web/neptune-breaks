import { cols, ObjectId, rules, type Order, type User } from '@/lib/db';
import { notify } from './notify';
import { refund, transfer } from './payments';

export type Fail = { ok: false; message: string };

export async function sellerOf(u: User | null) {
  if (!u?.sellerId) return null;
  const s = await (await cols()).sellers.findOne({ _id: u.sellerId });
  return s && !s.suspended ? s : null;
}

/** Called when an order is paid: records what the seller will get (item total minus the platform fee). */
export async function recordPayout(order: Order) {
  const c = await cols();
  const r = await rules();
  const fee = Math.round(order.itemsCents * r.feePercent / 100);
  await c.payouts.updateOne({ orderId: order._id }, {
    $setOnInsert: {
      _id: new ObjectId(), sellerId: order.sellerId, orderId: order._id, orderNumber: order.number, grossCents: order.totalCents, feeCents: fee,
      refundCents: 0, netCents: order.totalCents - fee, status: 'waiting', availableAt: null, paidAt: null, transferId: null, createdAt: new Date(),
    },
  }, { upsert: true });
}

const CARRIERS = ['USPS', 'UPS', 'FedEx', 'DHL'];

/** Seller moves an order along: packed → shipped (with tracking) → delivered. */
export async function fulfil(sellerId: ObjectId, orderId: string, action: 'pack' | 'ship' | 'deliver', tracking?: { carrier: string; number: string }): Promise<{ ok: true } | Fail> {
  const c = await cols();
  const o = ObjectId.isValid(orderId) ? await c.orders.findOne({ _id: new ObjectId(orderId), sellerId }) : null;
  if (!o) return { ok: false, message: 'Order not found' };
  if (o.status !== 'paid') return { ok: false, message: 'Only paid orders can be shipped' };
  const f = o.fulfilment ?? 'unfulfilled';
  if (action === 'pack') {
    if (f !== 'unfulfilled') return { ok: false, message: 'Already packed' };
    await c.orders.updateOne({ _id: o._id }, { $set: { fulfilment: 'packed' } });
    return { ok: true };
  }
  if (action === 'ship') {
    if (f === 'shipped' || f === 'delivered') return { ok: false, message: 'Already shipped' };
    const carrier = CARRIERS.find((x) => x.toLowerCase() === tracking?.carrier.trim().toLowerCase());
    const number = tracking?.number.replace(/\s+/g, '').toUpperCase() ?? '';
    if (!carrier || !/^[A-Z0-9]{8,40}$/.test(number)) return { ok: false, message: 'Pick the carrier and type the tracking number (letters and numbers only)' };
    const set = { fulfilment: 'shipped' as const, tracking: { carrier, number }, shippedAt: new Date() };
    // Shop orders packed in the same show box ship with it.
    await c.orders.updateMany({ $or: [{ _id: o._id }, { shipsWith: o._id }] }, { $set: set });
    void notify([o.buyerId], { kind: 'shipped', title: `${o.number} has shipped`, body: `${carrier} tracking ${number}`, href: `/orders/${o.number}` }, { email: true });
    return { ok: true };
  }
  if (f !== 'shipped') return { ok: false, message: 'Mark it shipped first' };
  await markDelivered(o);
  return { ok: true };
}

/** Delivered: start the payout clock and lift a new buyer's spending limit (their first order arrived). */
export async function markDelivered(o: Order) {
  const c = await cols();
  const r = await rules();
  const now = new Date();
  const ids = (await c.orders.find({ $or: [{ _id: o._id }, { shipsWith: o._id }] }).project<{ _id: ObjectId }>({ _id: 1 }).toArray()).map((x) => x._id);
  await c.orders.updateMany({ _id: { $in: ids }, fulfilment: { $ne: 'delivered' } }, { $set: { fulfilment: 'delivered', deliveredAt: now } });
  await c.payouts.updateMany({ orderId: { $in: ids }, status: 'waiting' }, { $set: { status: 'ready', availableAt: new Date(now.getTime() + r.payoutHoldDays * 86_400_000) } });
  await c.users.updateOne({ _id: o.buyerId, spendLimitCents: { $ne: null } }, { $set: { spendLimitCents: null } });
  void notify([o.buyerId], { kind: 'delivered', title: `${o.number} was delivered`, body: 'Enjoy your cards! Something wrong? Report it from the order page.', href: `/orders/${o.number}` });
}

/** Pays out every payout whose hold has passed, unless the order has an open problem. Runs every few minutes. */
export async function releasePayouts(now = new Date()): Promise<number> {
  const c = await cols();
  let paid = 0;
  for (const p of await c.payouts.find({ status: 'ready', availableAt: { $lte: now } }).toArray()) {
    if (await c.cases.findOne({ orderId: p.orderId, status: { $in: ['open', 'seller_replied'] } })) continue;
    const seller = await c.sellers.findOne({ _id: p.sellerId });
    if (!seller || seller.suspended) continue;
    const amount = p.netCents - p.refundCents;
    if (amount <= 0) { await c.payouts.updateOne({ _id: p._id }, { $set: { status: 'paid', paidAt: now } }); continue; }
    const t = await transfer(seller.stripeAccountId, amount, `payout_${p._id}`, p.orderNumber);
    if (!t.ok) continue;
    await c.payouts.updateOne({ _id: p._id, status: 'ready' }, { $set: { status: 'paid', paidAt: now, transferId: t.ref } });
    paid++;
  }
  return paid;
}

/** Seller (or admin) answers a problem report, refunds, or closes it. */
export async function handleCase(by: 'seller' | 'admin', sellerId: ObjectId | null, caseId: string, action: 'reply' | 'refund' | 'close', text: string, amountCents?: number): Promise<{ ok: true } | Fail> {
  const c = await cols();
  const k = ObjectId.isValid(caseId) ? await c.cases.findOne({ _id: new ObjectId(caseId), ...(sellerId ? { sellerId } : {}) }) : null;
  if (!k) return { ok: false, message: 'Request not found' };
  if (k.status === 'refunded' || k.status === 'closed') return { ok: false, message: 'This request is already closed' };
  const order = await c.orders.findOne({ _id: k.orderId });
  if (!order) return { ok: false, message: 'Order not found' };
  const msg = text.trim().slice(0, 1000);
  if (action === 'reply') {
    if (msg.length < 2) return { ok: false, message: 'Write a reply' };
    await c.cases.updateOne({ _id: k._id }, { $push: { messages: { from: by, text: msg, at: new Date() } }, $set: { status: 'seller_replied' } });
    void notify([k.buyerId], { kind: 'case', title: `Reply about ${order.number}`, body: msg.slice(0, 140), href: `/orders/${order.number}` }, { email: true });
    return { ok: true };
  }
  if (action === 'refund') {
    const max = order.totalCents;
    const amount = Math.round(amountCents ?? max);
    if (!Number.isInteger(amount) || amount <= 0 || amount > max) return { ok: false, message: `Refund between $0.01 and $${(max / 100).toFixed(2)}` };
    const r = await refund(order.paymentRef, amount, `case_${k._id}`);
    if (!r.ok) return { ok: false, message: r.reason };
    await c.cases.updateOne({ _id: k._id }, { $set: { status: 'refunded' }, $push: { messages: { from: by, text: msg || `Refunded $${(amount / 100).toFixed(2)}.`, at: new Date() } } });
    await c.payouts.updateOne({ orderId: order._id }, { $inc: { refundCents: amount } });
    void notify([k.buyerId], { kind: 'case', title: `Refund of $${(amount / 100).toFixed(2)} on ${order.number}`, body: 'It shows on your card in 5 to 10 business days.', href: `/orders/${order.number}` }, { email: true });
    return { ok: true };
  }
  await c.cases.updateOne({ _id: k._id }, { $set: { status: 'closed' }, ...(msg ? { $push: { messages: { from: by, text: msg, at: new Date() } } } : {}) });
  return { ok: true };
}

export function slugify(s: string): string {
  return s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'item';
}
