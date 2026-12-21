import { describe, it, expect } from 'vitest';
import { applyBid, closeAuction, incrementFor, minNextBid, nextBidder, withinSpendLimit, type ItemState } from './core';
import { commitmentFor, hashEntries, newSeed, pickWinnerIndex, verifyDraw } from './fair';

const T0 = 1_000_000;
const item = (over: Partial<ItemState> = {}): ItemState => ({
  itemId: '1', auctionType: 'standard', startCents: 100, incrementCents: null, buyNowCents: null,
  status: 'live', currentCents: null, leaderId: null, leaderMaxCents: null, endsAt: T0 + 20_000,
  bidCount: 0, antiSnipe: true, ...over,
});

function run(s: ItemState, ...bids: Array<[number, 'bid' | 'max' | 'buy_now', number, number?]>) {
  let state = s;
  const outcomes = [];
  for (const [userId, kind, amountCents, at] of bids) {
    const o = applyBid(state, { userId: String(userId), kind, amountCents, now: at ?? T0 });
    outcomes.push(o);
    if (o.ok) state = o.state;
  }
  return { state, outcomes };
}

describe('increments', () => {
  it('follows the table', () => {
    expect(incrementFor(0)).toBe(100);
    expect(incrementFor(2_499)).toBe(100);
    expect(incrementFor(2_500)).toBe(200);
    expect(incrementFor(30_000)).toBe(1_000);
    expect(incrementFor(300_000)).toBe(10_000);
  });
  it('uses the host fixed step when set', () => {
    expect(incrementFor(9_000, 400)).toBe(400);
    expect(minNextBid(item({ currentCents: 8_600, incrementCents: 400 }))).toBe(9_000);
  });
});

describe('plain bids', () => {
  it('first bid must be at least the start price', () => {
    const { outcomes } = run(item({ startCents: 500 }), [1, 'bid', 400]);
    expect(outcomes[0]).toMatchObject({ ok: false, code: 'too_low', minCents: 500 });
  });
  it('sets the price to the typed amount and takes the lead', () => {
    const { state } = run(item(), [1, 'bid', 100], [2, 'bid', 300]);
    expect(state.currentCents).toBe(300);
    expect(state.leaderId).toBe('2');
  });
  it('rejects a bid under the next increment', () => {
    const { outcomes } = run(item(), [1, 'bid', 1_000], [2, 'bid', 1_050]);
    expect(outcomes[1]).toMatchObject({ ok: false, code: 'too_low', minCents: 1_100 });
  });
  it('leader cannot bid against themselves', () => {
    const { outcomes } = run(item(), [1, 'bid', 100], [1, 'bid', 200]);
    expect(outcomes[1]).toMatchObject({ ok: false, code: 'already_winning' });
  });
  it('bids are decided strictly in arrival order, so the second identical bid loses', () => {
    const { state, outcomes } = run(item(), [1, 'bid', 500], [2, 'bid', 500]);
    expect(outcomes[1].ok).toBe(false);
    expect(state.leaderId).toBe('1');
  });
});

describe('max (proxy) bids', () => {
  it('a first max bid opens at the start price', () => {
    const { state } = run(item({ startCents: 100 }), [1, 'max', 5_000]);
    expect(state.currentCents).toBe(100);
    expect(state.leaderMaxCents).toBe(5_000);
  });
  it('the hidden max defends against a lower plain bid', () => {
    const { state, outcomes } = run(item(), [1, 'max', 5_000], [2, 'bid', 2_000]);
    expect(state.leaderId).toBe('1');
    expect(state.currentCents).toBe(2_100);
    expect(outcomes[1]).toMatchObject({ ok: true, autoOutbid: true, leaderChanged: false });
  });
  it('a higher max takes the lead at one increment above the old max', () => {
    const { state } = run(item(), [1, 'max', 5_000], [2, 'max', 9_000]);
    expect(state.leaderId).toBe('2');
    expect(state.currentCents).toBe(5_200);
  });
  it('a challenger max only slightly above wins at their own max', () => {
    const { state } = run(item(), [1, 'max', 5_000], [2, 'max', 5_100]);
    expect(state.leaderId).toBe('2');
    expect(state.currentCents).toBe(5_100);
  });
  it('a tie on max goes to the earlier bidder', () => {
    const { state } = run(item(), [1, 'max', 5_000], [2, 'max', 5_000]);
    expect(state.leaderId).toBe('1');
    expect(state.currentCents).toBe(5_000);
  });
  it('the leader can raise their max without moving the price', () => {
    const { state } = run(item(), [1, 'bid', 1_000], [1, 'max', 8_000]);
    expect(state.currentCents).toBe(1_000);
    expect(state.leaderMaxCents).toBe(8_000);
  });
  it('a plain bid above the leader max sets the price to the typed amount', () => {
    const { state } = run(item(), [1, 'max', 3_000], [2, 'bid', 4_000]);
    expect(state.leaderId).toBe('2');
    expect(state.currentCents).toBe(4_000);
  });
});

describe('timing', () => {
  it('rejects a bid at or after the close time', () => {
    const { outcomes } = run(item(), [1, 'bid', 100, T0 + 20_000]);
    expect(outcomes[0]).toMatchObject({ ok: false, code: 'closed' });
  });
  it('anti-snipe: a bid in the last 5 s resets the clock to 5 s', () => {
    const { state, outcomes } = run(item(), [1, 'bid', 100, T0 + 18_000]);
    expect(outcomes[0]).toMatchObject({ ok: true, extended: true });
    expect(state.endsAt).toBe(T0 + 23_000);
  });
  it('anti-snipe does not apply earlier than the last 5 s', () => {
    const { state } = run(item(), [1, 'bid', 100, T0 + 10_000]);
    expect(state.endsAt).toBe(T0 + 20_000);
  });
  it('sudden death never extends', () => {
    const { state } = run(item({ auctionType: 'sudden_death' }), [1, 'bid', 100, T0 + 19_900]);
    expect(state.endsAt).toBe(T0 + 20_000);
  });
  it('host can switch anti-snipe off', () => {
    const { state } = run(item({ antiSnipe: false }), [1, 'bid', 100, T0 + 19_000]);
    expect(state.endsAt).toBe(T0 + 20_000);
  });
});

describe('buy it now', () => {
  it('fixed-price items sell instantly to the first buyer', () => {
    const { state, outcomes } = run(item({ auctionType: 'buy_now', buyNowCents: 4_500 }), [1, 'buy_now', 4_500], [2, 'buy_now', 4_500]);
    expect(state.status).toBe('sold');
    expect(state.leaderId).toBe('1');
    expect(outcomes[1].ok).toBe(false);
  });
  it('BIN on an auction disappears after the first bid', () => {
    const { outcomes } = run(item({ buyNowCents: 9_000 }), [1, 'bid', 100], [2, 'buy_now', 9_000]);
    expect(outcomes[1]).toMatchObject({ ok: false, code: 'buy_now_unavailable' });
  });
  it('fixed-price items reject ordinary bids', () => {
    const { outcomes } = run(item({ auctionType: 'buy_now', buyNowCents: 4_500 }), [1, 'bid', 4_500]);
    expect(outcomes[0].ok).toBe(false);
  });
});

describe('closing and fallbacks', () => {
  it('sells to the leader at the visible price', () => {
    const { state } = run(item(), [1, 'max', 5_000], [2, 'bid', 2_000]);
    expect(closeAuction(state)).toMatchObject({ winnerId: '1', finalCents: 2_100 });
  });
  it('no bids → unsold', () => {
    expect(closeAuction(item()).state.status).toBe('unsold');
  });
  it('offers the item to the next-highest bidder when payment fails', () => {
    const log = [
      { userId: '2', kind: 'bid' as const, amountCents: 1_500, accepted: true, seq: 1 },
      { userId: '3', kind: 'max' as const, amountCents: 9_000, accepted: true, seq: 2 },
      { userId: '1', kind: 'bid' as const, amountCents: 2_000, accepted: true, seq: 3 },
      { userId: '4', kind: 'bid' as const, amountCents: 1_800, accepted: false, seq: 4 },
    ];
    expect(nextBidder(log, ['3'], 9_000)).toEqual({ userId: '1', priceCents: 2_000 });
    expect(nextBidder(log, ['3', '1', '2'], 9_000)).toBeNull();
  });
  it('spending limit for new accounts', () => {
    expect(withinSpendLimit(null, 99_999, 1)).toBe(true);
    expect(withinSpendLimit(25_000, 20_000, 5_000)).toBe(true);
    expect(withinSpendLimit(25_000, 20_000, 5_100)).toBe(false);
  });
});

describe('provably fair giveaways', () => {
  it('commitment, draw and verification agree', () => {
    const seed = newSeed();
    const ids = ['12', '7', '33', '4', '90'];
    const idx = pickWinnerIndex(seed, '5', hashEntries(ids), ids.length);
    expect(idx).toBeGreaterThanOrEqual(0);
    expect(idx).toBeLessThan(ids.length);
    expect(verifyDraw({ seed, commitment: commitmentFor(seed), giveawayId: '5', entrantIds: ids, winnerIndex: idx }).ok).toBe(true);
  });
  it('a swapped seed fails verification', () => {
    const seed = newSeed();
    expect(verifyDraw({ seed: newSeed(), commitment: commitmentFor(seed), giveawayId: '1', entrantIds: ['1', '2'], winnerIndex: 0 }).commitmentOk).toBe(false);
  });
  it('is spread evenly across entrants', () => {
    const counts = [0, 0, 0, 0];
    for (let i = 0; i < 4_000; i++) counts[pickWinnerIndex(newSeed(), '1', 'x', 4)]++;
    for (const c of counts) expect(c).toBeGreaterThan(850);
  });
});
