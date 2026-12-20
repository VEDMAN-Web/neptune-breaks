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
  /** Shop: listings saved for later, cart lines, sellers followed. Older accounts may not have them yet. */
  watch?: ObjectId[];
  cart?: Array<{ listingId: ObjectId; addedAt: Date }>;
  following?: ObjectId[];
  /** Email for important events (show live, payment problems, shipping). */
  emailAlerts?: boolean;
  /** Muted users can watch and bid but not chat. */
  muted?: boolean;
  /** Banned users cannot sign in. */
  banned?: boolean;
  createdAt: Date;
}

export interface LoginCode { email: string; hash: string; expiresAt: Date; tries: number }
export interface Session { _id: string; userId: ObjectId; expiresAt: Date }

export interface Seller {
  _id: ObjectId; slug: string; name: string; city: string; verified: boolean; banner?: string | null; bio?: string;
  /** Stripe Connect account that receives payouts. */
  stripeAccountId?: string | null;
  payoutsReady?: boolean;
  suspended?: boolean;
  createdAt: Date;
}

export interface Application {
  _id: ObjectId;
  userId: ObjectId;
  businessName: string;
  city: string;
  bio: string;
  links: string;
  experience: string;
  stripeAccountId: string | null;
  payoutsReady: boolean;
  agreedAt: Date;
  status: 'pending' | 'approved' | 'rejected';
  note: string | null;
  createdAt: Date;
  decidedAt: Date | null;
}

/** Money owed to a seller for one order: the order total minus the platform fee, paid after delivery. */
export interface Payout {
  _id: ObjectId;
  sellerId: ObjectId;
  orderId: ObjectId;
  orderNumber: string;
  grossCents: number;
  feeCents: number;
  refundCents: number;
  netCents: number;
  status: 'waiting' | 'ready' | 'paid' | 'held';
  availableAt: Date | null;
  paidAt: Date | null;
  transferId: string | null;
  createdAt: Date;
}

export interface Message { _id: ObjectId; thread: string; buyerId: ObjectId; sellerId: ObjectId; from: 'buyer' | 'seller'; text: string; at: Date; readBy: string[] }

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
  art: string; // CSS gradient, used when there is no cover picture
  /** Cover picture for tiles and the shared show page. */
  cover?: string | null;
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
export interface Chat {
  _id?: ObjectId; showId: ObjectId; userId: string; name: string; text: string; host: boolean; at: Date;
  /** Viewers who reported this message; an admin or the host reviews it. */
  reportedBy?: string[];
  removed?: boolean;
  reviewed?: boolean;
}

export type Fulfilment = 'unfulfilled' | 'packed' | 'shipped' | 'delivered';

export interface Order {
  _id: ObjectId;
  number: string;
  /** 'show' = wins from a live show (one per buyer per show); 'shop' = a store checkout. */
  kind?: 'show' | 'shop';
  /** Set for show orders. Shop orders get a fresh id so the one-per-show rule never blocks them. */
  showId: ObjectId;
  sellerId: ObjectId;
  buyerId: ObjectId;
  lines: Array<{ itemId: ObjectId; name: string; cents: number }>;
  /** Shop orders that ride in the buyer's show box: shipping is free and the seller packs them together. */
  shipsWith?: ObjectId | null;
  fulfilment?: Fulfilment;
  tracking?: { carrier: string; number: string } | null;
  shippedAt?: Date | null;
  deliveredAt?: Date | null;
  itemsCents: number;
  shippingCents: number;
  totalCents: number;
  status: 'paid' | 'payment_failed' | 'canceled';
  payDueAt: Date | null;
  paymentRef: string | null;
  failReason: string | null;
  createdAt: Date;
}

export interface Listing {
  _id: ObjectId;
  slug: string;
  sellerId: ObjectId;
  title: string;
  player: string;
  sport: 'Basketball' | 'Football' | 'Baseball' | 'Soccer' | 'Pokémon' | 'Other';
  year: number;
  set: string;
  grade: string; // e.g. "PSA 10", "Raw"
  priceCents: number;
  status: 'active' | 'sold' | 'draft';
  art: string; // placeholder gradient until photo upload
  photos: string[];
  description: string;
  createdAt: Date;
  soldAt: Date | null;
}

export interface Notice {
  _id: ObjectId;
  userId: ObjectId;
  kind: 'live' | 'won' | 'paid' | 'payment_failed' | 'shipped' | 'delivered' | 'price_drop' | 'case' | 'giveaway' | 'seller';
  title: string;
  body: string;
  href: string;
  readAt: Date | null;
  createdAt: Date;
}

/** A buyer's problem with an order. The seller has 2 days to answer before an admin steps in. */
export interface Case {
  _id: ObjectId;
  orderId: ObjectId;
  buyerId: ObjectId;
  sellerId: ObjectId;
  reason: 'damaged' | 'wrong_item' | 'missing_item' | 'not_arrived' | 'other';
  status: 'open' | 'seller_replied' | 'refunded' | 'closed';
  messages: Array<{ from: 'buyer' | 'seller' | 'admin'; text: string; at: Date }>;
  replyBy: Date;
  /** Set once an admin has been told the seller did not answer in time. */
  escalated?: boolean;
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
    listings: d.collection<Listing>('listings'),
    notices: d.collection<Notice>('notices'),
    cases: d.collection<Case>('cases'),
    applications: d.collection<Application>('applications'),
    payouts: d.collection<Payout>('payouts'),
    messages: d.collection<Message>('messages'),
    settings: d.collection<SettingsDoc>('settings'),
  };
  g.__indexed ??= indexes(c).catch((e) => { g.__indexed = undefined; throw e; });
  await g.__indexed;
  return c;
}

async function indexes(c: {
  users: import('mongodb').Collection<User>; codes: import('mongodb').Collection<LoginCode>; sessions: import('mongodb').Collection<Session>;
  sellers: import('mongodb').Collection<Seller>; shows: import('mongodb').Collection<Show>; items: import('mongodb').Collection<Item>;
  bids: import('mongodb').Collection<Bid>; chat: import('mongodb').Collection<Chat>; orders: import('mongodb').Collection<Order>; giveaways: import('mongodb').Collection<Giveaway>;
  listings: import('mongodb').Collection<Listing>; notices: import('mongodb').Collection<Notice>; cases: import('mongodb').Collection<Case>;
  applications: import('mongodb').Collection<Application>; payouts: import('mongodb').Collection<Payout>; messages: import('mongodb').Collection<Message>;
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
    c.chat.createIndex({ reviewed: 1, 'reportedBy.0': 1 }),
    // One order per buyer per show, so ending a show twice can never charge twice.
    c.orders.createIndex({ showId: 1, buyerId: 1 }, { unique: true }),
    c.orders.createIndex({ buyerId: 1, createdAt: -1 }),
    c.giveaways.createIndex({ showId: 1, createdAt: -1 }),
    c.listings.createIndex({ slug: 1 }, { unique: true }),
    c.listings.createIndex({ status: 1, createdAt: -1 }),
    c.listings.createIndex({ sellerId: 1, status: 1 }),
    c.listings.createIndex({ title: 'text', player: 'text', set: 'text' }),
    c.notices.createIndex({ userId: 1, createdAt: -1 }),
    c.cases.createIndex({ orderId: 1 }),
    c.cases.createIndex({ status: 1, replyBy: 1 }),
    c.applications.createIndex({ userId: 1 }),
    c.applications.createIndex({ status: 1, createdAt: 1 }),
    c.payouts.createIndex({ orderId: 1 }, { unique: true }),
    c.payouts.createIndex({ sellerId: 1, status: 1 }),
    c.messages.createIndex({ thread: 1, at: 1 }),
    c.messages.createIndex({ sellerId: 1, at: -1 }),
    c.messages.createIndex({ buyerId: 1, at: -1 }),
  ]);
}

/** Platform rules Andrew can change in the admin panel. Defaults come from env until he saves them. */
export interface SettingsDoc {
  _id: 'rules';
  /** Platform fee in percent of each order's item total. Andrew sets this; 0 until he does. */
  feePercent: number;
  shippingCents: number;
  newAccountLimitCents: number;
  antiSnipe: boolean;
  payoutHoldDays: number;
  updatedAt: Date;
  updatedBy: string | null;
}

export async function rules(): Promise<Omit<SettingsDoc, '_id' | 'updatedAt' | 'updatedBy'>> {
  const d = await (await db()).collection<SettingsDoc>('settings').findOne({ _id: 'rules' });
  return {
    feePercent: d?.feePercent ?? settings.feePercent,
    shippingCents: d?.shippingCents ?? settings.shippingPerShowCents,
    newAccountLimitCents: d?.newAccountLimitCents ?? settings.newAccountLimitCents,
    antiSnipe: d?.antiSnipe ?? true,
    payoutHoldDays: d?.payoutHoldDays ?? settings.payoutHoldDays,
  };
}

export const oid = (s: string) => (ObjectId.isValid(s) ? new ObjectId(s) : null);
export { ObjectId };
