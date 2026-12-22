import { ObjectId } from 'mongodb';
import type { Server, Socket } from 'socket.io';
import { applyBid, closeAuction, minNextBid, withinSpendLimit, type BidKind, type ItemState } from './auction/core';
import { commitmentFor, hashEntries, newSeed, pickWinnerIndex } from './auction/fair';
import { cols, oid, rules, type Item, type Order, type Show, type User } from '@/lib/db';
import { charge } from './payments';
import { notify } from './notify';
import { recordPayout } from './seller';
import { readiness } from '@/lib/session';

const PAY_WINDOW_MS = 24 * 3_600_000;
const CHAT_GAP_MS = 2_000;

export type Ack = { ok: true; [k: string]: unknown } | { ok: false; message: string; code?: string; minCents?: number };

/** What every viewer may see about the item up for auction. The leader's hidden max is never sent. */
export function itemView(it: Item) {
  const state = toState(it);
  return {
    id: String(it._id), name: it.name, spotKey: it.spotKey, status: it.status, auctionType: it.auctionType,
    currentCents: it.currentCents, minNextCents: it.status === 'live' ? minNextBid(state) : null,
    buyNowCents: it.buyNowCents, leaderId: it.leaderId, leaderName: it.leaderName,
    endsAt: it.endsAt.getTime(), bidCount: it.bidCount, finalCents: it.finalCents,
  };
}
export type ItemView = ReturnType<typeof itemView>;

function toState(it: Item): ItemState {
  return {
    itemId: String(it._id), auctionType: it.auctionType, startCents: it.startCents, incrementCents: it.incrementCents,
    buyNowCents: it.buyNowCents, status: it.status, currentCents: it.currentCents, leaderId: it.leaderId,
    leaderMaxCents: it.leaderMaxCents, endsAt: it.endsAt.getTime(), bidCount: it.bidCount, antiSnipe: it.antiSnipe,
  };
}

const canHost = (u: User | null, show: Show) => !!u && (u.role === 'admin' || (!!u.sellerId && u.sellerId.equals(show.sellerId)));

export class Engine {
  private timers = new Map<string, NodeJS.Timeout>();
  private queues = new Map<string, Promise<unknown>>();
  private lastChat = new Map<string, number>();

  constructor(private io: Server) {}

  /** Set only by the demo (src/server/demo.ts): which show is the example one, and its example watcher count. */
  demo: { showId: string; viewers: number } | null = null;
  watching(showId: string) { return this.io.sockets.adapter.rooms.has(this.room(showId)); }
  pushViewers(showId: string) { void this.broadcastViewers(showId); }
  /** Asks everyone in the room to load the show again. */
  resync(showId: string) { this.io.to(this.room(showId)).emit('resync'); }
  nextBid(it: Item) { return minNextBid(toState(it)); }

  /** Runs one job at a time per show, so bids are decided in the order they arrive. */
  private serial<T>(showId: string, job: () => Promise<T>): Promise<T> {
    const prev = this.queues.get(showId) ?? Promise.resolve();
    const next = prev.then(job, job);
    this.queues.set(showId, next.catch(() => undefined));
    return next;
  }

  private room = (showId: string | ObjectId) => `show:${String(showId)}`;
  private userRoom = (userId: string | ObjectId) => `user:${String(userId)}`;

  /** After a restart: close auctions whose clock ran out, and re-arm the rest. */
  async restore() {
    const c = await cols();
    for (const it of await c.items.find({ status: 'live' }).toArray()) this.arm(it);
  }

  private arm(it: Item) {
    const id = String(it._id);
    clearTimeout(this.timers.get(id));
    const wait = Math.max(0, it.endsAt.getTime() - Date.now());
    this.timers.set(id, setTimeout(() => void this.serial(String(it.showId), () => this.close(id)), wait + 30));
  }

  async snapshot(showId: ObjectId, user: User | null) {
    const c = await cols();
    const [show, item, chat, giveaway] = await Promise.all([
      c.shows.findOne({ _id: showId }),
      c.items.find({ showId }).sort({ createdAt: -1 }).limit(1).next(),
      c.chat.find({ showId, removed: { $ne: true } }).sort({ at: -1 }).limit(30).toArray(),
      c.giveaways.find({ showId }).sort({ createdAt: -1 }).limit(1).next(),
    ]);
    const sold = await c.items.find({ showId, status: 'sold' }).sort({ createdAt: -1 }).toArray();
    const takenKeys = new Set(sold.map((s) => s.spotKey).filter(Boolean));
    if (item?.status === 'live' && item.spotKey) takenKeys.add(item.spotKey);
    const uid = user ? String(user._id) : null;
    // The last few accepted bids on the item on the block, newest first, for the "Latest bids" list.
    const recent = item ? await c.bids.find({ itemId: item._id, accepted: true }).sort({ seq: -1 }).limit(5).toArray() : [];
    const names = new Map((await c.users.find({ _id: { $in: recent.map((b) => oid(b.userId)).filter((x): x is ObjectId => !!x) } }, { projection: { username: 1 } }).toArray()).map((u) => [String(u._id), u.username ?? 'bidder']));
    return {
      bids: recent.map((b) => ({ who: names.get(b.userId) ?? 'bidder', cents: b.amountCents, seq: b.seq })),
      serverNow: Date.now(),
      show: show && { id: String(show._id), slug: show.slug, title: show.title, status: show.status, videoUrl: show.videoUrl, spots: show.spots, canHost: canHost(user, show), demo: this.demo?.showId === String(show._id) },
      item: item ? itemView(item) : null,
      myMaxCents: item && uid && item.leaderId === uid ? item.leaderMaxCents : null,
      taken: [...takenKeys],
      sold: sold.map((s) => ({ name: s.name, cents: s.finalCents, buyer: s.leaderName, spotKey: s.spotKey, mine: s.leaderId === uid })),
      chat: chat.reverse().map((m) => ({ id: String(m._id), name: m.name, text: m.text, host: !!m.host, at: m.at.getTime() })),
      giveaway: giveaway ? this.giveawayView(giveaway, uid) : null,
      me: user ? { id: uid, name: user.username, ...readiness(user), card: user.card ? `${user.card.brand} ${user.card.last4}` : null } : null,
    };
  }

  private giveawayView(g: { _id: ObjectId; prize: string; status: string; commitment: string; seed: string; entrants: string[]; winnerName: string | null; winnerIndex: number | null; entriesHash: string | null }, uid: string | null) {
    return {
      id: String(g._id), prize: g.prize, status: g.status, commitment: g.commitment, entrants: g.entrants.length,
      entered: !!uid && g.entrants.includes(uid), winnerName: g.winnerName,
      // The seed is revealed only after the draw, so nobody can predict the winner.
      seed: g.status === 'drawn' ? g.seed : null, winnerIndex: g.winnerIndex, entriesHash: g.entriesHash,
    };
  }

  /* ---------------- socket wiring ---------------- */

  attach(socket: Socket, getUser: () => Promise<User | null>) {
    const handle = (name: string, fn: (u: User | null, data: any) => Promise<Ack>) =>
      socket.on(name, async (data: unknown, ack?: (r: Ack) => void) => {
        try { ack?.(await fn(await getUser(), data ?? {})); }
        catch (e) { console.error(name, e); ack?.({ ok: false, message: 'Something went wrong. Try again.' }); }
      });

    handle('join', async (u, { showId }) => {
      const id = ObjectId.isValid(showId) ? new ObjectId(showId) : null;
      if (!id) return { ok: false, message: 'Show not found' };
      for (const r of socket.rooms) if (r.startsWith('show:')) socket.leave(r);
      socket.join(this.room(id));
      if (u) socket.join(this.userRoom(u._id));
      void this.broadcastViewers(String(id));
      return { ok: true, snapshot: await this.snapshot(id, u) };
    });
    handle('bid', (u, d) => this.bid(u, String(d.itemId), d.kind as BidKind, Number(d.amountCents)));
    handle('chat', (u, d) => this.chat(u, String(d.showId), String(d.text ?? '')));
    handle('chat:report', (u, d) => this.reportChat(u, String(d.chatId)));
    handle('host:chat:remove', (u, d) => this.removeChat(u, String(d.chatId), !!d.mute));
    handle('giveaway:enter', (u, d) => this.enterGiveaway(u, String(d.giveawayId)));
    handle('host:go-live', (u, d) => this.goLive(u, String(d.showId)));
    handle('host:start', (u, d) => this.startItem(u, String(d.showId), d));
    handle('host:end-show', (u, d) => this.endShow(u, String(d.showId)));
    handle('host:giveaway:open', (u, d) => this.openGiveaway(u, String(d.showId), String(d.prize ?? '')));
    handle('host:giveaway:draw', (u, d) => this.drawGiveaway(u, String(d.giveawayId)));
    socket.on('disconnecting', () => {
      for (const r of socket.rooms) if (r.startsWith('show:')) setTimeout(() => void this.broadcastViewers(r.slice(5)), 50);
    });
  }

  private viewerTimers = new Map<string, NodeJS.Timeout>();
  private async broadcastViewers(showId: string) {
    if (this.viewerTimers.has(showId)) return;
    this.viewerTimers.set(showId, setTimeout(async () => {
      this.viewerTimers.delete(showId);
      const n = (await this.io.in(this.room(showId)).fetchSockets()).length;
      this.io.to(this.room(showId)).emit('viewers', n + (this.demo?.showId === showId ? this.demo.viewers : 0));
    }, 400));
  }

  /* ---------------- host ---------------- */

  private async hostShow(u: User | null, showId: string) {
    const c = await cols();
    const show = ObjectId.isValid(showId) ? await c.shows.findOne({ _id: new ObjectId(showId) }) : null;
    if (!show) return { error: { ok: false as const, message: 'Show not found' } };
    if (!canHost(u, show)) return { error: { ok: false as const, message: 'Only the host can do that' } };
    return { show };
  }

  async goLive(u: User | null, showId: string): Promise<Ack> {
    const { show, error } = await this.hostShow(u, showId);
    if (error) return error;
    if (show.status === 'ended') return { ok: false, message: 'This show has ended' };
    const c = await cols();
    const was = show.status;
    await c.shows.updateOne({ _id: show._id }, { $set: { status: 'live' } });
    this.io.to(this.room(show._id)).emit('show', { status: 'live' });
    if (was !== 'live') {
      // Tell everyone who set a reminder or follows this seller.
      const fans = await c.users.find({ $or: [{ reminders: show._id }, { following: show.sellerId }] }).project<{ _id: ObjectId }>({ _id: 1 }).toArray();
      void notify(fans.map((f) => f._id), { kind: 'live', title: `${show.title} is live`, body: 'The show you wanted has started. Jump in and grab your spot.', href: `/live/${show.slug}` }, { email: true });
    }
    return { ok: true };
  }

  async startItem(u: User | null, showId: string, d: { spotKey?: string; name?: string; startCents?: number; seconds?: number; auctionType?: string; buyNowCents?: number }): Promise<Ack> {
    const { show, error } = await this.hostShow(u, showId);
    if (error) return error;
    return this.serial(showId, async () => {
      if (show.status !== 'live') return { ok: false, message: 'Go live first' };
      const c = await cols();
      const live = await c.items.findOne({ showId: show._id, status: 'live' });
      if (live) return { ok: false, message: 'Wait for the current auction to finish' };
      const spot = d.spotKey ? show.spots.find((s) => s.key === d.spotKey) : null;
      if (d.spotKey) {
        if (!spot) return { ok: false, message: 'Unknown spot' };
        if (await c.items.findOne({ showId: show._id, spotKey: spot.key, status: 'sold' })) return { ok: false, message: 'That spot is already sold' };
      }
      const name = spot ? `${spot.name} spot` : (d.name ?? '').trim().slice(0, 80);
      if (!name) return { ok: false, message: 'Give the item a name' };
      const seconds = Math.min(120, Math.max(5, Math.round(Number(d.seconds) || 15)));
      const startCents = Math.max(100, Math.round(Number(d.startCents) || 100));
      const auctionType = d.auctionType === 'sudden_death' ? 'sudden_death' : d.auctionType === 'buy_now' ? 'buy_now' : 'standard';
      const r = await rules();
      const it: Item = {
        _id: new ObjectId(), showId: show._id, spotKey: spot?.key ?? null, name, auctionType, startCents, incrementCents: null,
        buyNowCents: auctionType === 'buy_now' ? Math.max(100, Math.round(Number(d.buyNowCents) || startCents)) : null,
        status: 'live', currentCents: null, leaderId: null, leaderName: null, leaderMaxCents: null,
        endsAt: new Date(Date.now() + seconds * 1000), bidCount: 0, antiSnipe: r.antiSnipe, winnerId: null, finalCents: null, orderId: null, createdAt: new Date(),
      };
      await c.items.insertOne(it);
      this.arm(it);
      this.io.to(this.room(show._id)).emit('item', itemView(it), Date.now());
      // Everyone who starred this team hears that it is on the block.
      if (spot) {
        const fans = await c.users.find({ [`stars.${showId}`]: spot.key }).project<{ _id: ObjectId }>({ _id: 1 }).toArray();
        void notify(fans.map((f) => f._id), { kind: 'live', title: `${spot.name} is on the block`, body: `Bidding is open now in ${show.title}.`, href: `/live/${show.slug}` });
      }
      return { ok: true, itemId: String(it._id) };
    });
  }

  /* ---------------- bidding ---------------- */

  async bid(u: User | null, itemId: string, kind: BidKind, amountCents: number): Promise<Ack> {
    if (!u) return { ok: false, code: 'join', message: 'Join free to bid' };
    const ready = readiness(u);
    if (!ready.profileDone) return { ok: false, code: 'profile', message: 'Finish your account to bid' };
    if (!ready.hasCard) return { ok: false, code: 'card', message: 'Add a card to bid' };
    if (!['bid', 'max', 'buy_now'].includes(kind)) return { ok: false, message: 'Unknown bid type' };
    const c = await cols();
    const first = ObjectId.isValid(itemId) ? await c.items.findOne({ _id: new ObjectId(itemId) }) : null;
    if (!first) return { ok: false, message: 'Item not found' };
    const showId = String(first.showId);

    return this.serial(showId, async () => {
      const it = await c.items.findOne({ _id: first._id });
      if (!it) return { ok: false, message: 'Item not found' };
      const uid = String(u._id);
      if (u.sellerId) {
        const show = await c.shows.findOne({ _id: it.showId });
        if (show && u.sellerId.equals(show.sellerId)) return { ok: false, message: 'Sellers cannot bid in their own shows' };
      }
      const amount = kind === 'buy_now' ? (it.buyNowCents ?? 0) : amountCents;
      if (u.spendLimitCents !== null && !withinSpendLimit(u.spendLimitCents, await this.exposure(uid, it._id), amount)) {
        return { ok: false, code: 'limit', message: `New accounts can have up to $${u.spendLimitCents / 100} in wins and bids until a first order arrives.` };
      }
      const seq = it.bidCount + 1;
      const out = applyBid(toState(it), { userId: uid, kind, amountCents: amount, now: Date.now() });
      await c.bids.insertOne({ itemId: it._id, showId: it.showId, userId: uid, kind, amountCents: amount, accepted: out.ok, seq, at: new Date() });
      if (!out.ok) return { ok: false, code: out.code, message: out.message, minCents: out.minCents };

      const s = out.state;
      const leaderName = s.leaderId === uid ? u.username : s.leaderId === it.leaderId ? it.leaderName : null;
      const update: Partial<Item> = {
        status: s.status, currentCents: s.currentCents, leaderId: s.leaderId, leaderName, leaderMaxCents: s.leaderMaxCents,
        endsAt: new Date(s.endsAt), bidCount: s.bidCount,
      };
      await c.items.updateOne({ _id: it._id }, { $set: update });
      const next = { ...it, ...update } as Item;

      this.io.to(this.room(it.showId)).emit('item', itemView(next), Date.now());
      if (out.extended) this.io.to(this.room(it.showId)).emit('extended', { itemId });
      if (s.leaderId) this.io.to(this.userRoom(s.leaderId)).emit('mymax', { itemId, maxCents: s.leaderMaxCents });
      if (out.leaderChanged && out.previousLeaderId && out.previousLeaderId !== uid) {
        this.io.to(this.userRoom(out.previousLeaderId)).emit('outbid', { itemId, by: u.username, cents: s.currentCents });
      }
      if (out.soldNow) { clearTimeout(this.timers.get(itemId)); await this.close(itemId); }
      else if (out.extended) this.arm(next);
      return { ok: true, youLead: s.leaderId === uid, autoOutbid: out.autoOutbid, currentCents: s.currentCents };
    });
  }

  /** Money a user is on the hook for and hasn't received yet: wins not yet delivered + auctions they lead. */
  private async exposure(uid: string, exceptItem: ObjectId): Promise<number> {
    const c = await cols();
    const [won, leading, paid] = await Promise.all([
      c.items.find({ leaderId: uid, status: 'sold', orderId: null }).toArray(),
      c.items.find({ leaderId: uid, status: 'live', _id: { $ne: exceptItem } }).toArray(),
      c.orders.find({ buyerId: new ObjectId(uid), status: { $in: ['paid', 'payment_failed'] }, fulfilment: { $ne: 'delivered' } }).toArray(),
    ]);
    return won.reduce((a, i) => a + (i.finalCents ?? 0), 0)
      + leading.reduce((a, i) => a + (i.leaderMaxCents ?? i.currentCents ?? 0), 0)
      + paid.reduce((a, o) => a + o.itemsCents, 0);
  }

  private async close(itemId: string) {
    const c = await cols();
    const it = await c.items.findOne({ _id: new ObjectId(itemId) });
    if (!it) return;
    this.timers.delete(itemId);
    if (it.status === 'live' && it.endsAt.getTime() > Date.now() + 50) { this.arm(it); return; } // clock was extended
    const { state, winnerId, finalCents } = closeAuction(toState(it));
    const update: Partial<Item> = { status: state.status, winnerId: winnerId ? new ObjectId(winnerId) : null, finalCents };
    await c.items.updateOne({ _id: it._id }, { $set: update });
    const done = { ...it, ...update } as Item;
    this.io.to(this.room(it.showId)).emit('item', itemView(done), Date.now());
    if (winnerId) {
      this.io.to(this.userRoom(winnerId)).emit('won', { itemId, name: it.name, cents: finalCents });
      void notify([winnerId], { kind: 'won', title: `You won ${it.name}`, body: `$${((finalCents ?? 0) / 100).toFixed(2)}. You’re charged once, when the show ends.`, href: '/wins' });
    }
  }

  /* ---------------- end of show: one charge per buyer ---------------- */

  async endShow(u: User | null, showId: string): Promise<Ack> {
    const { show, error } = await this.hostShow(u, showId);
    if (error) return error;
    return this.serial(showId, async () => {
      const c = await cols();
      if (await c.items.findOne({ showId: show._id, status: 'live' })) return { ok: false, message: 'Wait for the current auction to finish' };
      await c.shows.updateOne({ _id: show._id }, { $set: { status: 'ended', endedAt: new Date() } });
      this.io.to(this.room(show._id)).emit('show', { status: 'ended' });
      const orders = await this.settle(show);
      return { ok: true, orders: orders.length, paid: orders.filter((o) => o.status === 'paid').length };
    });
  }

  async settle(show: Show): Promise<Order[]> {
    const c = await cols();
    const r = await rules();
    const won = await c.items.find({ showId: show._id, status: 'sold', orderId: null }).toArray();
    const byBuyer = new Map<string, Item[]>();
    for (const it of won) if (it.winnerId) byBuyer.set(String(it.winnerId), [...(byBuyer.get(String(it.winnerId)) ?? []), it]);
    const out: Order[] = [];
    for (const [buyerId, items] of byBuyer) {
      const itemsCents = items.reduce((a, i) => a + (i.finalCents ?? 0), 0);
      const order: Order = {
        _id: new ObjectId(), number: 'NB-' + Math.random().toString(36).slice(2, 8).toUpperCase(), showId: show._id, sellerId: show.sellerId,
        buyerId: new ObjectId(buyerId), lines: items.map((i) => ({ itemId: i._id, name: i.name, cents: i.finalCents ?? 0 })),
        itemsCents, shippingCents: r.shippingCents, totalCents: itemsCents + r.shippingCents,
        status: 'payment_failed', payDueAt: null, paymentRef: null, failReason: null, kind: 'show', fulfilment: 'unfulfilled', tracking: null, shipsWith: null, createdAt: new Date(),
      };
      await c.orders.insertOne(order);
      await c.items.updateMany({ _id: { $in: items.map((i) => i._id) } }, { $set: { orderId: order._id } });
      out.push(await this.pay(order, 1));
    }
    return out;
  }

  /** Charges an order. On failure the buyer gets 24 hours to fix their card. */
  async pay(order: Order, attempt: number): Promise<Order> {
    const c = await cols();
    const buyer = await c.users.findOne({ _id: order.buyerId });
    const res = await charge(buyer?.card ?? null, order.totalCents, `order_${order._id}_${attempt}`, `Neptune Breaks ${order.number}`);
    const set: Partial<Order> = res.ok
      ? { status: 'paid', paymentRef: res.ref, failReason: null, payDueAt: null }
      : { status: 'payment_failed', failReason: res.reason, payDueAt: order.payDueAt ?? new Date(Date.now() + PAY_WINDOW_MS) };
    await c.orders.updateOne({ _id: order._id }, { $set: set });
    const next = { ...order, ...set } as Order;
    if (next.status === 'paid') await recordPayout(next);
    this.io.to(this.userRoom(order.buyerId)).emit('order', { id: String(order._id), status: next.status, totalCents: next.totalCents });
    const total = `$${(next.totalCents / 100).toFixed(2)}`;
    void notify([order.buyerId], next.status === 'paid'
      ? { kind: 'paid', title: `Paid ${total} for ${order.number}`, body: 'Your box gets packed next. We’ll tell you when it ships.', href: `/orders/${order.number}` }
      : { kind: 'payment_failed', title: 'Your card was declined', body: `Pay ${total} within 24 hours to keep your wins.`, href: '/wins' }, { email: next.status !== 'paid' });
    return next;
  }

  /** Buyer fixed their card and tries again. */
  async retry(u: User, orderId: string): Promise<Ack> {
    const c = await cols();
    const order = ObjectId.isValid(orderId) ? await c.orders.findOne({ _id: new ObjectId(orderId), buyerId: u._id }) : null;
    if (!order) return { ok: false, message: 'Order not found' };
    if (order.status !== 'payment_failed') return { ok: false, message: 'This order does not need payment' };
    if (order.payDueAt && order.payDueAt < new Date()) {
      await c.orders.updateOne({ _id: order._id }, { $set: { status: 'canceled' } });
      return { ok: false, message: 'The 24 hours to pay have passed, so these wins were released.' };
    }
    const next = await this.pay(order, Date.now()); // a new key per retry; the same key never charges twice
    return next.status === 'paid' ? { ok: true } : { ok: false, message: next.failReason ?? 'Payment failed' };
  }

  /* ---------------- chat ---------------- */

  async chat(u: User | null, showId: string, text: string): Promise<Ack> {
    if (!u) return { ok: false, code: 'join', message: 'Join free to chat' };
    if (!readiness(u).profileDone) return { ok: false, code: 'profile', message: 'Finish your account to chat' };
    if (u.muted) return { ok: false, message: 'You can’t chat right now. You can still watch and bid.' };
    const t = text.replace(/\s+/g, ' ').trim().slice(0, 200);
    if (!t) return { ok: false, message: 'Type a message' };
    const key = String(u._id);
    if (Date.now() - (this.lastChat.get(key) ?? 0) < CHAT_GAP_MS) return { ok: false, message: 'Slow down a little' };
    this.lastChat.set(key, Date.now());
    const c = await cols();
    const show = ObjectId.isValid(showId) ? await c.shows.findOne({ _id: new ObjectId(showId) }) : null;
    if (!show) return { ok: false, message: 'Show not found' };
    const msg = { _id: new ObjectId(), showId: show._id, userId: key, name: u.username ?? 'guest', text: t, at: new Date(), host: canHost(u, show) };
    await c.chat.insertOne(msg);
    this.io.to(this.room(show._id)).emit('chat', { id: String(msg._id), name: msg.name, text: msg.text, host: msg.host, at: msg.at.getTime() });
    return { ok: true };
  }

  /** A viewer flags a chat message. It goes to the host console and the admin moderation queue. */
  async reportChat(u: User | null, chatId: string): Promise<Ack> {
    if (!u) return { ok: false, code: 'join', message: 'Join free to report' };
    if (!ObjectId.isValid(chatId)) return { ok: false, message: 'Message not found' };
    const c = await cols();
    const r = await c.chat.findOneAndUpdate({ _id: new ObjectId(chatId) }, { $addToSet: { reportedBy: String(u._id) } }, { returnDocument: 'after' });
    if (!r) return { ok: false, message: 'Message not found' };
    this.io.to(this.room(r.showId)).emit('chat:reported', { id: chatId, count: r.reportedBy?.length ?? 1 });
    return { ok: true };
  }

  /** Host or admin removes a message, and can mute its writer. */
  async removeChat(u: User | null, chatId: string, mute: boolean): Promise<Ack> {
    if (!ObjectId.isValid(chatId)) return { ok: false, message: 'Message not found' };
    const c = await cols();
    const m = await c.chat.findOne({ _id: new ObjectId(chatId) });
    if (!m) return { ok: false, message: 'Message not found' };
    const { error } = await this.hostShow(u, String(m.showId));
    if (error) return error;
    await c.chat.updateOne({ _id: m._id }, { $set: { removed: true, reviewed: true } });
    if (mute && ObjectId.isValid(m.userId)) await c.users.updateOne({ _id: new ObjectId(m.userId) }, { $set: { muted: true } });
    this.io.to(this.room(m.showId)).emit('chat:removed', { id: chatId });
    return { ok: true };
  }

  /* ---------------- free, provably fair giveaways ---------------- */

  async openGiveaway(u: User | null, showId: string, prize: string): Promise<Ack> {
    const { show, error } = await this.hostShow(u, showId);
    if (error) return error;
    const p = prize.trim().slice(0, 80);
    if (!p) return { ok: false, message: 'Name the prize' };
    const c = await cols();
    if (await c.giveaways.findOne({ showId: show._id, status: 'open' })) return { ok: false, message: 'A giveaway is already open' };
    const seed = newSeed();
    const g = { _id: new ObjectId(), showId: show._id, prize: p, status: 'open' as const, commitment: commitmentFor(seed), seed, entrants: [], entriesHash: null, winnerIndex: null, winnerId: null, winnerName: null, createdAt: new Date() };
    await c.giveaways.insertOne(g);
    this.io.to(this.room(show._id)).emit('giveaway', this.giveawayView(g, null));
    return { ok: true, giveawayId: String(g._id) };
  }

  async enterGiveaway(u: User | null, giveawayId: string): Promise<Ack> {
    if (!u) return { ok: false, code: 'join', message: 'Join free to enter' };
    if (!readiness(u).profileDone) return { ok: false, code: 'profile', message: 'Finish your account to enter' };
    const c = await cols();
    const id = ObjectId.isValid(giveawayId) ? new ObjectId(giveawayId) : null;
    const r = id && await c.giveaways.findOneAndUpdate({ _id: id, status: 'open' }, { $addToSet: { entrants: String(u._id) } }, { returnDocument: 'after' });
    if (!r) return { ok: false, message: 'This giveaway is closed' };
    this.io.to(this.room(r.showId)).emit('giveaway:count', { id: giveawayId, entrants: r.entrants.length });
    return { ok: true };
  }

  async drawGiveaway(u: User | null, giveawayId: string): Promise<Ack> {
    const c = await cols();
    const g = ObjectId.isValid(giveawayId) ? await c.giveaways.findOne({ _id: new ObjectId(giveawayId) }) : null;
    if (!g) return { ok: false, message: 'Giveaway not found' };
    const { error } = await this.hostShow(u, String(g.showId));
    if (error) return error;
    if (g.status !== 'open') return { ok: false, message: 'Already drawn' };
    if (!g.entrants.length) return { ok: false, message: 'Nobody has entered yet' };
    const entriesHash = hashEntries(g.entrants);
    const winnerIndex = pickWinnerIndex(g.seed, String(g._id), entriesHash, g.entrants.length);
    const winnerId = g.entrants[winnerIndex];
    const winner = await c.users.findOne({ _id: new ObjectId(winnerId) });
    const set = { status: 'drawn' as const, entriesHash, winnerIndex, winnerId, winnerName: winner?.username ?? 'winner' };
    await c.giveaways.updateOne({ _id: g._id }, { $set: set });
    this.io.to(this.room(g.showId)).emit('giveaway', this.giveawayView({ ...g, ...set }, null));
    this.io.to(this.userRoom(winnerId)).emit('giveaway:won', { prize: g.prize });
    void notify([winnerId], { kind: 'giveaway', title: 'You won a giveaway', body: g.prize, href: `/fair/${String(g._id)}` });
    return { ok: true, winnerName: set.winnerName };
  }
}

const g = globalThis as unknown as { __nbEngine?: Engine };
export const setEngine = (e: Engine) => { g.__nbEngine = e; };
export const engine = () => {
  if (!g.__nbEngine) throw new Error('Engine not started. Run the app with `npm run dev` (server.ts).');
  return g.__nbEngine;
};
