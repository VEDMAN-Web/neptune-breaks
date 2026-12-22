import { randomBytes } from 'node:crypto';
import { cols, ObjectId, rules, type Listing, type Order, type User } from '@/lib/db';
import { charge } from './payments';
import { notify } from './notify';
import { recordPayout } from './seller';

export const orderNumber = () => 'NB-' + randomBytes(4).toString('hex').toUpperCase().slice(0, 6);

/**
 * The buyer's open show box with a seller: a show order not yet packed, or wins in a show
 * that hasn't ended. Store cards from the same seller ride in that box with no shipping fee.
 */
async function showBox(buyerId: ObjectId, sellerId: ObjectId): Promise<{ orderId: ObjectId | null; label: string } | null> {
  const c = await cols();
  const order = await c.orders.findOne({ buyerId, sellerId, kind: 'show', status: { $in: ['paid', 'payment_failed'] }, fulfilment: 'unfulfilled' }, { sort: { createdAt: -1 } });
  if (order) return { orderId: order._id, label: `ships with your ${order.number} show box` };
  const liveShows = await c.shows.find({ sellerId, status: 'live' }).project<{ _id: ObjectId }>({ _id: 1 }).toArray();
  if (liveShows.length && await c.items.findOne({ showId: { $in: liveShows.map((s) => s._id) }, winnerId: buyerId, orderId: null })) {
    return { orderId: null, label: 'ships with tonight’s show box' };
  }
  return null;
}

/** Sellers the buyer has an open show box with, so their store cards ship free in it. */
export async function boxSellers(buyerId: ObjectId): Promise<ObjectId[]> {
  const c = await cols();
  const [orders, liveWins] = await Promise.all([
    c.orders.find({ buyerId, kind: 'show', status: { $in: ['paid', 'payment_failed'] }, fulfilment: 'unfulfilled' }).project<{ sellerId: ObjectId }>({ sellerId: 1 }).toArray(),
    c.items.find({ winnerId: buyerId, orderId: null }).project<{ showId: ObjectId }>({ showId: 1 }).toArray(),
  ]);
  const live = liveWins.length ? await c.shows.find({ _id: { $in: liveWins.map((w) => w.showId) }, status: 'live' }).project<{ sellerId: ObjectId }>({ sellerId: 1 }).toArray() : [];
  const ids = new Map<string, ObjectId>();
  for (const x of [...orders, ...live]) ids.set(String(x.sellerId), x.sellerId);
  return [...ids.values()];
}

export type CartGroup = {
  sellerId: string; sellerName: string;
  lines: Array<{ listingId: string; slug: string; title: string; grade: string; priceCents: number; art: string; photo: string | null; available: boolean }>;
  itemsCents: number; shippingCents: number; shipNote: string;
};

export async function cartView(u: User): Promise<{ groups: CartGroup[]; totalCents: number; count: number }> {
  const c = await cols();
  const ids = (u.cart ?? []).map((l) => l.listingId);
  const listings = await c.listings.find({ _id: { $in: ids } }).toArray();
  const sellers = new Map((await c.sellers.find({ _id: { $in: listings.map((l) => l.sellerId) } }).toArray()).map((s) => [String(s._id), s.name]));
  const r = await rules();
  const bySeller = new Map<string, Listing[]>();
  for (const l of listings) bySeller.set(String(l.sellerId), [...(bySeller.get(String(l.sellerId)) ?? []), l]);
  const groups: CartGroup[] = [];
  for (const [sellerId, ls] of bySeller) {
    const box = await showBox(u._id, new ObjectId(sellerId));
    const avail = ls.filter((l) => l.status === 'active');
    const itemsCents = avail.reduce((a, l) => a + l.priceCents, 0);
    groups.push({
      sellerId, sellerName: sellers.get(sellerId) ?? 'Seller',
      lines: ls.map((l) => ({ listingId: String(l._id), slug: l.slug, title: l.title, grade: l.grade, priceCents: l.priceCents, art: l.art, photo: l.photos?.[0] ?? null, available: l.status === 'active' })),
      itemsCents, shippingCents: box || !avail.length ? 0 : r.shippingCents,
      shipNote: box ? `Free · ${box.label}` : 'One flat rate per seller',
    });
  }
  const totalCents = groups.reduce((a, g) => a + g.itemsCents + g.shippingCents, 0);
  return { groups, totalCents, count: groups.reduce((a, g) => a + g.lines.filter((l) => l.available).length, 0) };
}

export type CheckoutResult = { ok: true; orders: string[] } | { ok: false; message: string; code?: string };

/** Pays for the cart: one order per seller, each charged to the saved card right away. */
export async function checkout(u: User): Promise<CheckoutResult> {
  if (!u.username || !u.dob) return { ok: false, code: 'profile', message: 'Finish your account first' };
  if (!u.card) return { ok: false, code: 'card', message: 'Add a card to pay' };
  const c = await cols();
  const view = await cartView(u);
  if (!view.count) return { ok: false, message: 'Your cart is empty' };
  const placed: string[] = [];
  const failed: string[] = [];
  for (const g of view.groups) {
    const sellerId = new ObjectId(g.sellerId);
    // Reserve each card so two buyers can never pay for the same one.
    const reserved: Listing[] = [];
    for (const line of g.lines.filter((l) => l.available)) {
      const r = await c.listings.findOneAndUpdate({ _id: new ObjectId(line.listingId), status: 'active' }, { $set: { status: 'sold', soldAt: new Date() } }, { returnDocument: 'after' });
      if (r) reserved.push(r);
    }
    if (!reserved.length) continue;
    const box = await showBox(u._id, sellerId);
    const itemsCents = reserved.reduce((a, l) => a + l.priceCents, 0);
    const shippingCents = box ? 0 : (await rules()).shippingCents;
    const order: Order = {
      _id: new ObjectId(), number: orderNumber(), kind: 'shop', showId: new ObjectId(), sellerId, buyerId: u._id,
      lines: reserved.map((l) => ({ itemId: l._id, name: `${l.title}, ${l.grade}`, cents: l.priceCents })),
      itemsCents, shippingCents, totalCents: itemsCents + shippingCents, status: 'payment_failed', payDueAt: null, paymentRef: null,
      failReason: null, shipsWith: box?.orderId ?? null, fulfilment: 'unfulfilled', tracking: null, shippedAt: null, deliveredAt: null, createdAt: new Date(),
    };
    const res = await charge(u.card, order.totalCents, `shop_${order._id}`, `Neptune Breaks ${order.number}`);
    if (!res.ok) {
      // Nothing was charged: put the cards back on sale and keep them in the cart.
      await c.listings.updateMany({ _id: { $in: reserved.map((l) => l._id) } }, { $set: { status: 'active', soldAt: null } });
      failed.push(res.reason);
      continue;
    }
    await c.orders.insertOne({ ...order, status: 'paid', paymentRef: res.ref });
    await recordPayout({ ...order, status: 'paid', paymentRef: res.ref });
    placed.push(order.number);
    const ids = reserved.map((l) => String(l._id));
    await c.users.updateOne({ _id: u._id }, { $pull: { cart: { listingId: { $in: reserved.map((l) => l._id) } } } });
    // Anyone else with these cards in their cart or watchlist loses them quietly.
    await c.users.updateMany({ 'cart.listingId': { $in: reserved.map((l) => l._id) } }, { $pull: { cart: { listingId: { $in: reserved.map((l) => l._id) } } } });
    void notify([u._id], { kind: 'paid', title: `Paid $${(order.totalCents / 100).toFixed(2)} for ${order.number}`, body: box ? 'It ships in your show box.' : 'We’ll tell you when it ships.', href: `/orders/${order.number}` });
    const seller = await c.users.find({ sellerId }).project<{ _id: ObjectId }>({ _id: 1 }).toArray();
    void notify(seller.map((s) => s._id), { kind: 'seller', title: `New order ${order.number}`, body: `${ids.length} card${ids.length > 1 ? 's' : ''} · $${(itemsCents / 100).toFixed(2)}`, href: '/studio/orders' });
  }
  if (!placed.length) return { ok: false, message: failed[0] ?? 'Those cards just sold. Your cart is updated.' };
  return { ok: true, orders: placed };
}
