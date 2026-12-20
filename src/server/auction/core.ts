/**
 * Auction rules — pure functions, no I/O. The live engine (src/server/engine.ts) feeds bids in
 * one at a time, in the order the server received them, and persists every result.
 *
 * Rules (PRD §5.1):
 *  - B3  one-tap bid at the next increment, custom bid, and max (proxy) bid
 *  - B4  standard timed auction, sudden death (no extension), buy-it-now
 *  - B5  anti-snipe: a bid in the last 5 s resets the clock to 5 s (host can turn off)
 *  - B6  bids decided on the server in the order received
 */

export type AuctionType = 'standard' | 'sudden_death' | 'buy_now';
export type BidKind = 'bid' | 'max' | 'buy_now';

export interface ItemState {
  itemId: string;
  auctionType: AuctionType;
  startCents: number;
  incrementCents: number | null;
  buyNowCents: number | null;
  status: 'live' | 'sold' | 'unsold';
  /** Visible price. null until the first accepted bid. */
  currentCents: number | null;
  leaderId: string | null;
  /** Hidden ceiling of the leader (their max bid, or their plain bid). */
  leaderMaxCents: number | null;
  endsAt: number;
  bidCount: number;
  antiSnipe: boolean;
}

export interface BidInput {
  userId: string;
  kind: BidKind;
  amountCents: number;
  now: number;
}

export type RejectCode =
  | 'closed' | 'too_low' | 'already_winning' | 'max_not_higher' | 'buy_now_unavailable' | 'invalid_amount';

export type BidOutcome =
  | {
      ok: true;
      state: ItemState;
      leaderChanged: boolean;
      previousLeaderId: string | null;
      /** True when the bidder was immediately beaten by the leader's hidden max. */
      autoOutbid: boolean;
      extended: boolean;
      soldNow: boolean;
    }
  | { ok: false; code: RejectCode; message: string; minCents?: number };

export const ANTI_SNIPE_WINDOW_MS = 5_000;
export const ANTI_SNIPE_RESET_MS = 5_000;

/** Increment table used when the host hasn't set a fixed step. */
export const INCREMENT_TABLE: Array<[upToCents: number, stepCents: number]> = [
  [2_500, 100],
  [10_000, 200],
  [25_000, 500],
  [50_000, 1_000],
  [100_000, 2_500],
  [250_000, 5_000],
  [Number.POSITIVE_INFINITY, 10_000],
];

export function incrementFor(priceCents: number, fixedCents?: number | null): number {
  if (fixedCents && fixedCents > 0) return fixedCents;
  for (const [upTo, step] of INCREMENT_TABLE) if (priceCents < upTo) return step;
  return 10_000;
}

/** The smallest bid the server will accept right now. */
export function minNextBid(s: ItemState): number {
  if (s.currentCents === null) return s.startCents;
  return s.currentCents + incrementFor(s.currentCents, s.incrementCents);
}

const dollars = (c: number) => `$${(c / 100).toLocaleString('en-US', { minimumFractionDigits: c % 100 ? 2 : 0 })}`;

export function applyBid(prev: ItemState, bid: BidInput): BidOutcome {
  if (prev.status !== 'live' || bid.now >= prev.endsAt) {
    return { ok: false, code: 'closed', message: 'Too late — this auction has closed.' };
  }
  if (!Number.isInteger(bid.amountCents) || bid.amountCents <= 0) {
    return { ok: false, code: 'invalid_amount', message: 'Enter a valid amount.' };
  }

  // ---- Buy it now -------------------------------------------------------
  if (bid.kind === 'buy_now') {
    const available = prev.buyNowCents !== null && (prev.auctionType === 'buy_now' || prev.currentCents === null);
    if (!available) return { ok: false, code: 'buy_now_unavailable', message: 'Buy it now is no longer available.' };
    const state: ItemState = {
      ...prev, status: 'sold', currentCents: prev.buyNowCents, leaderId: bid.userId,
      leaderMaxCents: prev.buyNowCents, bidCount: prev.bidCount + 1, endsAt: bid.now,
    };
    return { ok: true, state, leaderChanged: true, previousLeaderId: prev.leaderId, autoOutbid: false, extended: false, soldNow: true };
  }
  if (prev.auctionType === 'buy_now') {
    return { ok: false, code: 'buy_now_unavailable', message: 'This item is fixed price — tap Buy it now.' };
  }

  const min = minNextBid(prev);
  const s: ItemState = { ...prev, bidCount: prev.bidCount + 1 };
  let leaderChanged = false;
  let autoOutbid = false;

  if (prev.leaderId === bid.userId) {
    // The leader can only raise their own hidden max; the visible price does not move.
    if (bid.kind !== 'max') return { ok: false, code: 'already_winning', message: "You're already the high bidder." };
    if (bid.amountCents <= (prev.leaderMaxCents ?? 0)) {
      return { ok: false, code: 'max_not_higher', message: `Your max is already ${dollars(prev.leaderMaxCents ?? 0)}.` };
    }
    s.leaderMaxCents = bid.amountCents;
    s.bidCount = prev.bidCount; // raising your own max is not a new competing bid
    return finish(prev, s, bid, false, false);
  }

  if (bid.amountCents < min) {
    return { ok: false, code: 'too_low', message: `Bid at least ${dollars(min)}.`, minCents: min };
  }

  if (prev.leaderId === null) {
    s.leaderId = bid.userId;
    s.leaderMaxCents = bid.amountCents;
    // A first max bid opens at the start price; a plain bid sets the price to what was typed.
    s.currentCents = bid.kind === 'max' ? prev.startCents : bid.amountCents;
    leaderChanged = true;
  } else {
    const leaderMax = prev.leaderMaxCents ?? prev.currentCents ?? 0;
    if (bid.amountCents > leaderMax) {
      s.leaderId = bid.userId;
      s.leaderMaxCents = bid.amountCents;
      s.currentCents = bid.kind === 'max'
        ? Math.min(bid.amountCents, Math.max(min, leaderMax + incrementFor(leaderMax, prev.incrementCents)))
        : bid.amountCents;
      leaderChanged = true;
    } else {
      // The current leader's hidden max defends automatically. On a tie the earlier bidder wins.
      s.currentCents = Math.min(leaderMax, bid.amountCents + incrementFor(bid.amountCents, prev.incrementCents));
      if (bid.amountCents === leaderMax) s.currentCents = leaderMax;
      autoOutbid = true;
    }
  }
  return finish(prev, s, bid, leaderChanged, autoOutbid);
}

function finish(prev: ItemState, s: ItemState, bid: BidInput, leaderChanged: boolean, autoOutbid: boolean): BidOutcome {
  let extended = false;
  if (s.auctionType === 'standard' && s.antiSnipe && prev.endsAt - bid.now < ANTI_SNIPE_WINDOW_MS) {
    s.endsAt = bid.now + ANTI_SNIPE_RESET_MS;
    extended = true;
  }
  return { ok: true, state: s, leaderChanged, previousLeaderId: prev.leaderId, autoOutbid, extended, soldNow: false };
}

/** Called when the clock runs out. */
export function closeAuction(s: ItemState): { state: ItemState; winnerId: string | null; finalCents: number | null } {
  if (s.status !== 'live') return { state: s, winnerId: s.leaderId, finalCents: s.currentCents };
  if (s.leaderId === null || s.currentCents === null) {
    return { state: { ...s, status: 'unsold' }, winnerId: null, finalCents: null };
  }
  return { state: { ...s, status: 'sold' }, winnerId: s.leaderId, finalCents: s.currentCents };
}

export interface LoggedBid { userId: string; kind: BidKind; amountCents: number; accepted: boolean; seq: number }

/**
 * D6 — when a winner's payment fails, offer the item to the next-highest bidder.
 * Their price is the highest amount they actually committed to (a plain bid's amount,
 * or a max bid's ceiling capped at the original winning price).
 */
export function nextBidder(log: LoggedBid[], exclude: string[], finalCents: number): { userId: string; priceCents: number } | null {
  const best = new Map<string, { amount: number; seq: number }>();
  for (const b of log) {
    if (!b.accepted || b.kind === 'buy_now' || exclude.includes(b.userId)) continue;
    const amount = Math.min(b.amountCents, finalCents);
    const cur = best.get(b.userId);
    if (!cur || amount > cur.amount) best.set(b.userId, { amount, seq: b.seq });
  }
  let pick: { userId: string; priceCents: number; seq: number } | null = null;
  for (const [userId, v] of best) {
    if (!pick || v.amount > pick.priceCents || (v.amount === pick.priceCents && v.seq < pick.seq)) {
      pick = { userId, priceCents: v.amount, seq: v.seq };
    }
  }
  return pick ? { userId: pick.userId, priceCents: pick.priceCents } : null;
}

/**
 * D7 — fraud control: new accounts have a spending ceiling until their first orders are
 * delivered. Exposure = everything they've won or are leading but haven't received yet.
 */
export function withinSpendLimit(limitCents: number | null, exposureCents: number, bidCents: number): boolean {
  if (limitCents === null) return true;
  return exposureCents + bidCents <= limitCents;
}
