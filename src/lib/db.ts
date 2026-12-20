import { MongoClient, ObjectId, type Db } from 'mongodb';
import { settings } from './settings';

/** One MongoDB client per process (Next dev reloads modules, so it lives on globalThis). */
const g = globalThis as unknown as { __mongo?: Promise<MongoClient>; __indexed?: Promise<void> };

export async function db(): Promise<Db> {
  g.__mongo ??= new MongoClient(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017').connect();
  return (await g.__mongo).db(process.env.MONGODB_DB || 'neptune');
}

export type Role = 'buyer' | 'seller' | 'admin';

/** A saved card. Real cards live at Stripe; we keep only the brand, last 4 and Stripe ids. */
export interface Card {
  brand: string;
  last4: string;
  /** Test card used when no Stripe key is set. `declines` makes every charge fail. */
  fake: boolean;
  declines?: boolean;
  stripeCustomerId?: string;
  stripePaymentMethodId?: string;
}

export interface User {
  _id: ObjectId;
  email: string;
  username: string | null;
  dob: string | null; // YYYY-MM-DD, checked 18+
  agreedAt: Date | null;
  role: Role;
  sellerId: ObjectId | null;
  card: Card | null;
  /** New-account ceiling on wins + live bids (PRD D7). null = no limit. */
  spendLimitCents: number | null;
  reminders: ObjectId[];
  /** Starred team keys per show id. */
  stars: Record<string, string[]>;
  createdAt: Date;
}

export interface LoginCode { email: string; hash: string; expiresAt: Date; tries: number }
export interface Session { _id: string; userId: ObjectId; expiresAt: Date }

export interface Seller { _id: ObjectId; slug: string; name: string; city: string; verified: boolean; createdAt: Date }

export interface Spot { key: string; name: string; color: string }

export interface Show {
  _id: ObjectId;
  slug: string;
  sellerId: ObjectId;
  title: string;
  format: 'team' | 'singles';
  startsAt: Date;
  status: 'scheduled' | 'live' | 'ended';
  boxNote: string;
  art: string; // CSS gradient for tiles
  spots: Spot[];
  /** Daily.co room URL, wired up in a later phase. */
  videoUrl: string | null;
  remindedCount: number;
  endedAt: Date | null;
  createdAt: Date;
}

/** One auction in a show: a team spot or a single card. */
export interface Item {
  _id: ObjectId;
  showId: ObjectId;
  spotKey: string | null;
  name: string;
  auctionType: 'standard' | 'sudden_death' | 'buy_now';
  startCents: number;
  incrementCents: number | null;
  buyNowCents: number | null;
  status: 'live' | 'sold' | 'unsold';
  currentCents: number | null;
  leaderId: string | null;
  leaderName: string | null;
  leaderMaxCents: number | null;
  endsAt: Date;
  bidCount: number;
  antiSnipe: boolean;
  winnerId: ObjectId | null;
  finalCents: number | null;
  orderId: ObjectId | null;
  createdAt: Date;
}

export interface Bid { itemId: ObjectId; showId: ObjectId; userId: string; kind: 'bid' | 'max' | 'buy_now'; amountCents: number; accepted: boolean; seq: number; at: Date }
export interface Chat { showId: ObjectId; userId: string; name: string; text: string; host: boolean; at: Date }

export interface Order {
  _id: ObjectId;
  number: string;
  showId: ObjectId;
  sellerId: ObjectId;
  buyerId: ObjectId;
  lines: Array<{ itemId: ObjectId; name: string; cents: number }>;
  itemsCents: number;
  shippingCents: number;
  totalCents: number;
  status: 'paid' | 'payment_failed' | 'canceled';
  payDueAt: Date | null;
  paymentRef: string | null;
  failReason: string | null;
  createdAt: Date;
}

export interface Giveaway {
  _id: ObjectId;
  showId: ObjectId;
  prize: string;
  status: 'open' | 'drawn';
  commitment: string;
  /** Secret until the draw, then published so anyone can check the result. */
  seed: string;
  entrants: string[];
  entriesHash: string | null;
  winnerIndex: number | null;
  winnerId: string | null;
  winnerName: string | null;
  createdAt: Date;
}

export async function cols() {
  const d = await db();
  const c = {
    users: d.collection<User>('users'),
    codes: d.collection<LoginCode>('codes'),
    sessions: d.collection<Session>('sessions'),
    sellers: d.collection<Seller>('sellers'),
    shows: d.collection<Show>('shows'),
    items: d.collection<Item>('items'),
    bids: d.collection<Bid>('bids'),
    chat: d.collection<Chat>('chat'),
    orders: d.collection<Order>('orders'),
    giveaways: d.collection<Giveaway>('giveaways'),
  };
  g.__indexed ??= indexes(c).catch((e) => { g.__indexed = undefined; throw e; });
  await g.__indexed;
  return c;
}

async function indexes(c: {
  users: import('mongodb').Collection<User>; codes: import('mongodb').Collection<LoginCode>; sessions: import('mongodb').Collection<Session>;
  sellers: import('mongodb').Collection<Seller>; shows: import('mongodb').Collection<Show>; items: import('mongodb').Collection<Item>;
  bids: import('mongodb').Collection<Bid>; chat: import('mongodb').Collection<Chat>; orders: import('mongodb').Collection<Order>; giveaways: import('mongodb').Collection<Giveaway>;
}) {
  await Promise.all([
    c.users.createIndex({ email: 1 }, { unique: true }),
    c.users.createIndex({ username: 1 }, { unique: true, partialFilterExpression: { username: { $type: 'string' } } }),
    c.codes.createIndex({ email: 1 }),
    c.codes.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    c.sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    c.sellers.createIndex({ slug: 1 }, { unique: true }),
    c.shows.createIndex({ slug: 1 }, { unique: true }),
    c.shows.createIndex({ status: 1, startsAt: 1 }),
    c.items.createIndex({ showId: 1, createdAt: -1 }),
    c.items.createIndex({ status: 1 }),
    c.items.createIndex({ leaderId: 1, status: 1 }),
    c.bids.createIndex({ itemId: 1, seq: 1 }),
    c.chat.createIndex({ showId: 1, at: -1 }),
    // One order per buyer per show, so ending a show twice can never charge twice.
    c.orders.createIndex({ showId: 1, buyerId: 1 }, { unique: true }),
    c.orders.createIndex({ buyerId: 1, createdAt: -1 }),
    c.giveaways.createIndex({ showId: 1, createdAt: -1 }),
  ]);
}

/** Platform rules. Andrew will edit these from the admin panel in a later phase. */
export async function rules() {
  return { newAccountLimitCents: settings.newAccountLimitCents, shippingCents: settings.shippingPerShowCents, antiSnipe: true };
}

export const oid = (s: string) => (ObjectId.isValid(s) ? new ObjectId(s) : null);
export { ObjectId };
