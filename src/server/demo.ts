/**
 * Demo data for the test site, switched on with DEMO=1. It fills every page with example sellers, shows,
 * sales and orders, and runs one example live show with practice bidders.
 * It never runs when real Stripe keys are set, so practice bidders can never bid against real money.
 * Everything it adds is tagged `demo: true` and can be removed with clearDemo().
 */
import { cols, ObjectId, type Item, type Listing, type Notice, type Order, type Payout, type Seller, type Show, type User } from '@/lib/db';
import { SPOT_PRESETS } from '@/lib/spots';
import { commitmentFor, hashEntries, newSeed, pickWinnerIndex } from './auction/fair';
import type { Engine } from './engine';
import { fakeCard, stripeEnabled } from './payments';

const VERSION = 1;
const DAY = 86_400_000;
const LIVE_SLUG = 'prizm-hobby-break-3';
const tag = { demo: true } as object;

/** Repeatable random numbers, so the example data looks the same after every deploy. */
function rng(seed: number) {
  let a = seed;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const pick = <T,>(r: () => number, a: T[]) => a[Math.floor(r() * a.length)];

const NAMES = ['ana', 'jt_rips', 'mike', 'dee', 'sam', 'slabqueen', 'mvp_mo', 'tealdeck', 'cardinal_kay', 'raffy', 'goldfoil', 'rookie_ray', 'packdaddy', 'court_vision', 'endzone_eli', 'bigcity_ben', 'diamond_dot', 'topshelf_tj', 'waxwagon', 'midwest_mel', 'nola_nate', 'pullparty', 'sleeve_steve', 'gridiron_gia'];
const PARTS_A = ['card', 'wax', 'slab', 'rip', 'hobby', 'foil', 'prism', 'chase', 'auto', 'patch', 'vault', 'mint'];
const PARTS_B = ['jay', 'kim', 'leo', 'max', 'nina', 'omar', 'pat', 'quinn', 'rosa', 'theo', 'uma', 'vic'];

const SELLERS: Pick<Seller, 'slug' | 'name' | 'city' | 'banner' | 'bio'>[] = [
  { slug: 'neptune-breaks', name: 'Neptune Breaks', city: 'Temecula, CA', banner: '/img/site/studio.webp', bio: 'Team breaks, case breaks and graded singles, live from Temecula.' },
  { slug: 'coastline-cards', name: 'Coastline Cards', city: 'San Diego, CA', banner: '/img/site/field.webp', bio: 'Football breaks and low-numbered parallels.' },
  { slug: 'harbor-hobby', name: 'Harbor Hobby', city: 'Tacoma, WA', banner: '/img/site/studio-2.webp', bio: 'Baseball jumbo boxes for prospect hunters.' },
  { slug: 'ridgeline-rips', name: 'Ridgeline Rips', city: 'Denver, CO', banner: '/img/site/court.webp', bio: 'Basketball cases, opened start to finish.' },
  { slug: 'lakeside-slabs', name: 'Lakeside Slabs', city: 'Madison, WI', banner: '/img/site/crowd.webp', bio: 'PSA 10 rookies, auctioned one at a time.' },
];

type Plan = { slug: string; seller: string; title: string; format: Show['format']; sport: keyof typeof SPOT_PRESETS | null; day: number; hourPT: number; note: string; reminded: number };
const PLANS: Plan[] = [
  { slug: 'topps-chrome-12-box-case', seller: 'neptune-breaks', title: '2025 Topps Chrome, 12-box case', format: 'team', sport: 'football', day: 0, hourPT: 20, note: '12 sealed hobby boxes, one full case. 20 packs per box, 4 cards per pack. 1 autograph per box on average.', reminded: 412 },
  { slug: 'graded-rookies-psa-10-night', seller: 'lakeside-slabs', title: 'Graded rookies, PSA 10 night', format: 'singles', sport: null, day: 1, hourPT: 18, note: '40 graded rookie cards, each starting at $1. Every slab is shown front and back before bidding opens.', reminded: 268 },
  { slug: 'select-football-6-boxes', seller: 'coastline-cards', title: 'Select Football Hobby, 6 boxes', format: 'team', sport: 'football', day: 2, hourPT: 19, note: '6 sealed hobby boxes. 12 packs per box. 1 autograph and 1 memorabilia card per box on average.', reminded: 341 },
  { slug: 'bowman-baseball-jumbo', seller: 'harbor-hobby', title: 'Bowman Baseball jumbo, 4 boxes', format: 'team', sport: 'baseball', day: 3, hourPT: 17, note: '4 sealed jumbo boxes. 12 packs per box, 32 cards per pack. 3 autographs per box on average.', reminded: 187 },
  { slug: 'chrome-basketball-case', seller: 'ridgeline-rips', title: 'Chrome Basketball case, pick your team', format: 'team', sport: 'basketball', day: 3, hourPT: 20, note: '12 sealed hobby boxes, one full case. 24 packs per box. 2 autographs per box on average.', reminded: 295 },
  { slug: 'sunday-giveaway-stream', seller: 'neptune-breaks', title: 'Sunday giveaway stream', format: 'singles', sport: null, day: 5, hourPT: 11, note: 'Free giveaways all show, plus singles from $1. No purchase needed to enter.', reminded: 523 },
];
const LIVE_NOTE = '1 sealed hobby box. 12 packs, 12 cards per pack. 2 autographs per box on average.';

/** Today or later at this hour in California (UTC-8 in winter). A time that has passed moves on a week. */
function at(day: number, hourPT: number) {
  const d = new Date(Date.now() - 8 * 3_600_000 + day * DAY);
  d.setUTCHours(hourPT, 0, 0, 0);
  let t = d.getTime() + 8 * 3_600_000;
  if (t < Date.now() + 20 * 60_000) t += day === 0 ? DAY : 7 * DAY;
  return new Date(t);
}

export async function clearDemo() {
  const c = await cols();
  const q = tag as Record<string, unknown>;
  await Promise.all([c.users, c.listings, c.items, c.orders, c.payouts, c.notices, c.giveaways, c.chat].map((x) => (x as { deleteMany(f: object): Promise<unknown> }).deleteMany(q)));
  await c.shows.deleteMany({ ...q, status: 'ended' } as object);
}

async function build() {
  const c = await cols();
  const r = rng(20261223);
  await clearDemo();

  /* people */
  const names = [...NAMES, ...PARTS_A.flatMap((a, i) => PARTS_B.map((b, k) => `${a}_${b}${(i * 12 + k) % 3 ? '' : (i + k) % 90 + 10}`))];
  const taken = new Set((await c.users.find({ username: { $in: names } }).project<{ username: string }>({ username: 1 }).toArray()).map((u) => u.username));
  const sellers = new Map<string, Seller>();
  for (const s of SELLERS) {
    const doc = await c.sellers.findOneAndUpdate({ slug: s.slug }, { $set: { banner: s.banner, bio: s.bio }, $setOnInsert: { _id: new ObjectId(), slug: s.slug, name: s.name, city: s.city, verified: true, createdAt: new Date(Date.now() - 300 * DAY) } }, { upsert: true, returnDocument: 'after' });
    sellers.set(s.slug, doc!);
  }
  const ids = [...sellers.values()].map((s) => s._id);
  const bots: User[] = names.filter((n) => !taken.has(n)).map((username, i) => ({
    _id: new ObjectId(), email: `${username}@demo.invalid`, username, dob: '1990-01-01', agreedAt: new Date(), role: 'buyer', sellerId: null, card: fakeCard(false), spendLimitCents: null,
    reminders: [], stars: {}, watch: [], cart: [], following: ids.filter((_, k) => r() < [0.86, 0.61, 0.44, 0.52, 0.57][k]), emailAlerts: false, createdAt: new Date(Date.now() - (20 + i) * DAY), ...tag,
  }));
  await c.users.insertMany(bots);

  /* shows */
  for (const p of PLANS) {
    await c.shows.updateOne({ slug: p.slug }, {
      $set: { sellerId: sellers.get(p.seller)!._id, title: p.title, format: p.format, spots: p.sport ? SPOT_PRESETS[p.sport].spots : [], boxNote: p.note, cover: `/img/shows/${p.slug}.webp`, startsAt: at(p.day, p.hourPT), status: 'scheduled', remindedCount: p.reminded, endedAt: null, ...tag },
      $setOnInsert: { _id: new ObjectId(), slug: p.slug, art: 'linear-gradient(160deg,#5B45F0,#1A3F90)', videoUrl: null, createdAt: new Date() },
    }, { upsert: true });
  }

  /* cards: spread the store across sellers, and give every graded card a price history */
  const cards = await c.listings.find({ status: 'active' }).sort({ slug: 1 }).toArray();
  const owners = ['neptune-breaks', 'coastline-cards', 'neptune-breaks', 'lakeside-slabs', 'ridgeline-rips', 'harbor-hobby'];
  const past: Listing[] = [];
  for (const [i, l] of cards.entries()) {
    if (SELLERS.some((s) => sellers.get(s.slug)!._id.equals(l.sellerId))) await c.listings.updateOne({ _id: l._id }, { $set: { sellerId: sellers.get(owners[i % owners.length])!._id } });
    const n = 7 + Math.floor(r() * 4);
    let price = l.priceCents * (0.7 + r() * 0.14);
    for (let k = 0; k < n; k++) {
      if (k) price += (l.priceCents * 0.99 - price) * 0.26 + l.priceCents * (r() - 0.5) * 0.09;
      const soldAt = new Date(Date.now() - (n - k) * 13 * DAY - r() * 6 * DAY);
      past.push({ ...l, _id: new ObjectId(), slug: `sold-${l.slug}-${k + 1}`, sellerId: sellers.get(pick(r, owners))!._id, status: 'sold', priceCents: Math.max(500, Math.round(price / 100) * 100), createdAt: new Date(soldAt.getTime() - 5 * DAY), soldAt, ...tag });
    }
  }
  if (past.length) await c.listings.insertMany(past);

  /* finished shows, their winners, orders and payouts */
  const shows: Show[] = [], items: Item[] = [], orders: Order[] = [], payouts: Payout[] = [], notices: Notice[] = [];
  let num = 104_200;
  const order = (o: Pick<Order, 'showId' | 'sellerId' | 'buyerId' | 'lines' | 'kind' | 'fulfilment' | 'createdAt'>): Order => {
    const itemsCents = o.lines.reduce((a, x) => a + x.cents, 0);
    const sent = o.fulfilment === 'shipped' || o.fulfilment === 'delivered';
    const shippedAt = sent ? new Date(o.createdAt.getTime() + 1.4 * DAY) : null;
    const doc: Order = {
      ...o, _id: new ObjectId(), number: `NB-${(num += 1 + Math.floor(r() * 6))}`, itemsCents, shippingCents: 600, totalCents: itemsCents + 600, status: 'paid', payDueAt: null, paymentRef: 'demo', failReason: null, shipsWith: null,
      tracking: sent ? { carrier: 'USPS', number: `94001${String(10_000_000_000 + Math.floor(r() * 8e10))}` } : null, shippedAt, deliveredAt: o.fulfilment === 'delivered' ? new Date(o.createdAt.getTime() + 4.6 * DAY) : null, ...tag,
    };
    orders.push(doc);
    const age = (Date.now() - o.createdAt.getTime()) / DAY;
    payouts.push({
      _id: new ObjectId(), sellerId: o.sellerId, orderId: doc._id, orderNumber: doc.number, grossCents: doc.totalCents, feeCents: 0, refundCents: 0, netCents: doc.totalCents,
      status: o.fulfilment !== 'delivered' ? 'waiting' : age > 8 ? 'paid' : 'ready', availableAt: doc.deliveredAt ? new Date(doc.deliveredAt.getTime() + 3 * DAY) : null, paidAt: age > 8 && doc.deliveredAt ? new Date(doc.deliveredAt.getTime() + 3 * DAY) : null, transferId: null, createdAt: o.createdAt, ...tag,
    } as Payout);
    return doc;
  };
  const HISTORY: { seller: string; title: string; sport: keyof typeof SPOT_PRESETS; ago: number; ful: Order['fulfilment']; cover: string }[] = [
    { seller: 'neptune-breaks', title: '2025 Prizm Hobby, team break #2', sport: 'football', ago: 2, ful: 'unfulfilled', cover: 'prizm-hobby-break-3' },
    { seller: 'coastline-cards', title: 'Select Football Hobby, 4 boxes', sport: 'football', ago: 5, ful: 'shipped', cover: 'select-football-6-boxes' },
    { seller: 'ridgeline-rips', title: 'Chrome Basketball, 6 boxes', sport: 'basketball', ago: 9, ful: 'delivered', cover: 'chrome-basketball-case' },
    { seller: 'neptune-breaks', title: '2025 Prizm Hobby, team break #1', sport: 'football', ago: 12, ful: 'delivered', cover: 'prizm-hobby-break-3' },
    { seller: 'harbor-hobby', title: 'Bowman Baseball, 2 jumbo boxes', sport: 'baseball', ago: 16, ful: 'delivered', cover: 'bowman-baseball-jumbo' },
  ];
  const real = await c.users.find({ email: { $in: [process.env.SEED_HOST_EMAIL || 'host@neptunebreaks.test', process.env.SEED_ADMIN_EMAIL || 'admin@neptunebreaks.test', 'buyer@neptunebreaks.test'] } }).toArray();
  for (const [h, x] of HISTORY.entries()) {
    const seller = sellers.get(x.seller)!;
    const ended = new Date(Date.now() - x.ago * DAY);
    const show: Show = { _id: new ObjectId(), slug: `past-${x.seller}-${h + 1}`, sellerId: seller._id, title: x.title, format: 'team', startsAt: new Date(ended.getTime() - 5_400_000), status: 'ended', boxNote: '', art: '', cover: `/img/shows/${x.cover}.webp`, spots: SPOT_PRESETS[x.sport].spots, videoUrl: null, remindedCount: 180 + Math.floor(r() * 200), endedAt: ended, createdAt: ended, ...tag };
    shows.push(show);
    const won = new Map<string, { u: User; lines: Order['lines'] }>();
    const field = bots.slice(0, 16);
    show.spots.forEach((s, i) => {
      // The test accounts buy from other sellers, so their Wins page has something in it.
      const guest = real.filter((u) => !u.sellerId?.equals(seller._id));
      const u = guest.length && i % 9 === 4 ? guest[Math.floor(i / 9) % guest.length] : pick(r, field);
      const cents = Math.round(18 + r() * r() * 170) * 100;
      const when = new Date(ended.getTime() - (show.spots.length - i) * 95_000);
      const it: Item = { _id: new ObjectId(), showId: show._id, spotKey: s.key, name: `${s.name} spot`, auctionType: 'standard', startCents: 100, incrementCents: null, buyNowCents: null, status: 'sold', currentCents: cents, leaderId: String(u._id), leaderName: u.username, leaderMaxCents: null, endsAt: when, bidCount: 6 + Math.floor(r() * 20), antiSnipe: true, winnerId: u._id, finalCents: cents, orderId: null, createdAt: when, ...tag };
      items.push(it);
      const w = won.get(String(u._id)) ?? { u, lines: [] };
      w.lines.push({ itemId: it._id, name: it.name, cents }); won.set(String(u._id), w);
    });
    let n = 0;
    for (const { u, lines } of won.values()) {
      const o = order({ showId: show._id, sellerId: seller._id, buyerId: u._id, lines, kind: 'show', fulfilment: x.ful === 'unfulfilled' && n++ % 2 ? 'packed' : x.ful, createdAt: ended });
      for (const it of items) if (it.showId.equals(show._id) && it.winnerId?.equals(u._id)) it.orderId = o._id;
      if (!real.includes(u)) continue;
      const say = (kind: Notice['kind'], title: string, body: string, when: Date, read: boolean) => notices.push({ _id: new ObjectId(), userId: u._id, kind, title, body, href: `/orders/${o.number}`, readAt: read ? when : null, createdAt: when, ...tag } as Notice);
      say('won', `You won ${lines[0].name}`, `$${(lines[0].cents / 100).toFixed(2)} in ${x.title}.`, new Date(ended.getTime() - 1_800_000), true);
      if (o.shippedAt) say('shipped', `${o.number} has shipped`, `USPS tracking ${o.tracking!.number}`, o.shippedAt, x.ago > 6);
      if (o.deliveredAt && o.deliveredAt < new Date()) say('delivered', `${o.number} was delivered`, 'Enjoy your cards. Something wrong? Report it from the order page.', o.deliveredAt, x.ago > 10);
    }
  }
  /* store orders over the last six weeks */
  const spread = ['neptune-breaks', 'neptune-breaks', 'neptune-breaks', 'coastline-cards', 'lakeside-slabs', 'ridgeline-rips', 'harbor-hobby'];
  for (let i = 0; i < 130; i++) {
    const age = r() * 42, l = pick(r, past);
    order({ showId: new ObjectId(), sellerId: sellers.get(pick(r, spread))!._id, buyerId: pick(r, bots)._id, lines: [{ itemId: l._id, name: l.title, cents: l.priceCents }], kind: 'shop', fulfilment: age < 0.8 ? 'unfulfilled' : age < 1.6 ? 'packed' : age < 5 ? 'shipped' : 'delivered', createdAt: new Date(Date.now() - age * DAY) });
  }
  await c.shows.insertMany(shows);
  await c.items.insertMany(items);
  await c.orders.insertMany(orders);
  await c.payouts.insertMany(payouts);

  /* one finished giveaway with a real, checkable draw */
  const g = { _id: new ObjectId(), seed: newSeed() }, entrants = bots.slice(0, 64).map((b) => String(b._id)), entriesHash = hashEntries(entrants);
  const w = pickWinnerIndex(g.seed, String(g._id), entriesHash, entrants.length);
  await c.giveaways.insertOne({ ...g, showId: shows[0]._id, prize: 'One sealed 2025 Prizm pack', status: 'drawn', commitment: commitmentFor(g.seed), entrants, entriesHash, winnerIndex: w, winnerId: entrants[w], winnerName: bots[w].username, createdAt: shows[0].endedAt!, ...tag });

  /* the test accounts follow sellers, keep a watchlist and get news */
  const soon = await c.shows.find({ slug: { $in: PLANS.map((p) => p.slug) } }).sort({ startsAt: 1 }).toArray();
  const watch = cards.filter((l) => l.priceCents > 15_000);
  for (const [i, u] of real.entries()) {
    await c.users.updateOne({ _id: u._id }, {
      $addToSet: { following: { $each: ids.filter((s) => !u.sellerId?.equals(s)).slice(0, 4) }, watch: { $each: watch.slice(i, i + 4).map((l) => l._id) }, reminders: { $each: [soon[0]._id, soon[1]._id, soon[3]._id] } },
      ...(u.card || stripeEnabled() ? {} : { $set: { card: fakeCard(false) } }),
    });
    const k = watch[(i + 2) % watch.length];
    notices.push(
      { _id: new ObjectId(), userId: u._id, kind: 'price_drop', title: 'Price drop on your watchlist', body: `${k.title} is now $${(k.priceCents / 100).toFixed(0)}.`, href: `/card/${k.slug}`, readAt: null, createdAt: new Date(Date.now() - 5 * 3_600_000), ...tag } as Notice,
      { _id: new ObjectId(), userId: u._id, kind: 'live', title: '2025 Prizm Hobby, team break #3 is live', body: 'The show you wanted has started. Jump in and grab your team.', href: `/live/${LIVE_SLUG}`, readAt: null, createdAt: new Date(Date.now() - 40 * 60_000), ...tag } as Notice,
    );
  }
  if (notices.length) await c.notices.insertMany(notices);
}

/** Shows never sit in the past: a finished slot moves on by a week. */
async function rollShows() {
  const c = await cols();
  for (const p of PLANS) await c.shows.updateOne({ slug: p.slug, demo: true, startsAt: { $lt: new Date(Date.now() + 5 * 60_000) } } as object, { $set: { startsAt: at(p.day, p.hourPT) } });
}

const CHAT = ['LETS GO', 'who needs Dallas?', 'that price is wild', 'first break here, this is fun', 'come on rookie auto', 'nice pickup!', 'saving my budget for the next one', 'clean box so far', 'GB fans where you at', 'that parallel is gorgeous', 'one more bid...', 'you got a steal', 'how many packs left?', 'good luck everyone', 'I need that one for the PC', 'worth every dollar', 'shipping was fast last time', 'been waiting for this team all night'];
const HOST = ['Next team is up. Check your max bids.', 'Welcome in, everybody. All 32 teams are on the board.', 'Every card pulled for your team ships, base included.', 'Late bids add 5 seconds, so nobody gets sniped.', 'Star your team on the show page and we ping you when it is up.'];

/** The example live show. It only moves while someone is watching, so an empty room costs nothing. */
class DemoShow {
  private show!: Show; private host!: User; private bots: User[] = [];
  private limit = new Map<string, number>();
  private nextAt = 0; private bidAt = 0; private chatAt = 0; private viewAt = 0; private drawAt = 0; private sinceDraw = 0; private busy = false; private stage = 0;
  constructor(private engine: Engine) {}

  async start(rebuilt: boolean) {
    const c = await cols();
    const seller = await c.sellers.findOne({ slug: 'neptune-breaks' });
    const host = await c.users.findOne({ sellerId: seller!._id, role: 'seller' });
    this.bots = await c.users.find({ ...tag, username: { $in: NAMES } } as object).toArray();
    if (!seller || !host || this.bots.length < 5) return;
    this.host = host;
    const had = await c.shows.findOne({ slug: LIVE_SLUG });
    await c.shows.updateOne({ slug: LIVE_SLUG }, {
      $set: { sellerId: seller._id, title: '2025 Prizm Hobby, team break #3', format: 'team', status: 'live', endedAt: null, startsAt: new Date(Date.now() - 1_500_000), spots: SPOT_PRESETS.football.spots, boxNote: LIVE_NOTE, cover: `/img/shows/${LIVE_SLUG}.webp`, remindedCount: 638, ...tag },
      $setOnInsert: { _id: new ObjectId(), slug: LIVE_SLUG, art: 'linear-gradient(160deg,#3C8DF0,#1A3F90)', videoUrl: null, createdAt: new Date() },
    }, { upsert: true });
    this.show = (await c.shows.findOne({ slug: LIVE_SLUG }))!;
    this.engine.demo = { showId: String(this.show._id), viewers: 12400 };
    if (rebuilt || !had || (await c.items.countDocuments({ showId: this.show._id, status: 'sold' })) < 6) await this.reset();
    setInterval(() => { if (!this.busy) { this.busy = true; void this.tick().catch((e) => console.error('demo', e)).finally(() => { this.busy = false; }); } }, 450);
  }

  /** Starts the board again with a few teams already sold. Real testers keep what they won, as a paid test order. */
  private async reset() {
    const c = await cols();
    const id = this.show._id;
    const mine = await c.items.find({ showId: id, status: 'sold', orderId: null }).toArray();
    const real = new Set((await c.users.find({ _id: { $in: mine.flatMap((i) => (i.winnerId ? [i.winnerId] : [])) }, email: { $not: /@demo\.invalid$/ } }).project<{ _id: ObjectId }>({ _id: 1 }).toArray()).map((u) => String(u._id)));
    const won = mine.filter((i) => i.winnerId && real.has(String(i.winnerId)));
    if (won.length) {
      const done: Show = { ...this.show, _id: new ObjectId(), slug: `past-live-${Date.now()}`, status: 'ended', endedAt: new Date() };
      await c.shows.insertOne(done);
      await c.items.updateMany({ _id: { $in: won.map((i) => i._id) } }, { $set: { showId: done._id } });
      await this.engine.settle(done);
    }
    await Promise.all([c.items.deleteMany({ showId: id }), c.bids.deleteMany({ showId: id }), c.chat.deleteMany({ showId: id }), c.giveaways.deleteMany({ showId: id }), c.notices.deleteMany({ userId: { $in: this.bots.map((b) => b._id) } })]);
    const early = this.show.spots.filter((_, i) => i % 4 === 1);
    await c.items.insertMany(early.map((s, i) => {
      const u = this.bots[(i * 5) % this.bots.length], cents = (28 + ((i * 37) % 90)) * 100, when = new Date(Date.now() - (early.length - i) * 70_000);
      return { _id: new ObjectId(), showId: id, spotKey: s.key, name: `${s.name} spot`, auctionType: 'standard' as const, startCents: 100, incrementCents: null, buyNowCents: null, status: 'sold' as const, currentCents: cents, leaderId: String(u._id), leaderName: u.username, leaderMaxCents: null, endsAt: when, bidCount: 9, antiSnipe: true, winnerId: u._id, finalCents: cents, orderId: null, createdAt: when, ...tag };
    }));
    await c.chat.insertMany([['ana', 'here for Dallas'], ['jt_rips', 'evening everyone'], ['neptune', HOST[1]], ['slabqueen', 'good luck all'], ['mvp_mo', 'that Buffalo spot was a steal']].map(([name, text], i) => {
      const u = this.bots.find((b) => b.username === name) ?? this.host;
      return { _id: new ObjectId(), showId: id, userId: String(u._id), name: u.username ?? name, text, host: u === this.host, at: new Date(Date.now() - (6 - i) * 20_000), ...tag };
    }));
    this.sinceDraw = 0;
    this.engine.resync(String(id));
  }

  private async tick() {
    const id = String(this.show._id), now = Date.now();
    if (!this.engine.watching(id)) return;
    const c = await cols();
    if (now > this.viewAt) {
      this.viewAt = now + 4000;
      this.engine.demo!.viewers = 12400 + Math.round(160 * Math.sin(now / 47_000) + 25 * Math.sin(now / 9_000));
      this.engine.pushViewers(id);
    }
    if (now > this.chatAt) {
      this.chatAt = now + 3500 + Math.random() * 5000;
      const host = Math.random() < 0.16;
      await this.engine.chat(host ? this.host : pick(Math.random, this.bots), id, pick(Math.random, host ? HOST : CHAT));
    }
    const live = await c.items.findOne({ showId: this.show._id, status: 'live' });
    if (live) { this.nextAt = now + 3800; return this.bid(live, now); }
    if (now < this.nextAt) return;
    const sold = new Set((await c.items.find({ showId: this.show._id, status: 'sold' }).project<{ spotKey: string }>({ spotKey: 1 }).toArray()).map((x) => x.spotKey));
    const open = this.show.spots.filter((s) => !sold.has(s.key));
    if (!open.length) { await this.reset(); this.nextAt = now + 5000; return; }
    await this.giveaway(now);
    const s = open[(this.stage++ * 7) % open.length];
    this.bidAt = now + 900;
    const res = await this.engine.startItem(this.host, id, { spotKey: s.key, startCents: 500, seconds: 14 });
    if (res.ok) { this.limit.set(String(res.itemId), (24 + Math.random() * Math.random() * 130) * 100); this.sinceDraw++; }
  }

  private async bid(it: Item, now: number) {
    if (now < this.bidAt || it.endsAt.getTime() - now < 400) return;
    this.bidAt = now + 700 + Math.random() * 2300;
    const cur = it.currentCents ?? 0, max = this.limit.get(String(it._id)) ?? 6000;
    const others = this.bots.filter((b) => String(b._id) !== it.leaderId);
    const next = this.engine.nextBid(it);
    if (next > max || (cur && Math.random() < 0.12)) return;
    await this.engine.bid(pick(Math.random, others), String(it._id), 'bid', next);
  }

  private async giveaway(now: number) {
    const c = await cols();
    const open = await c.giveaways.findOne({ showId: this.show._id, status: 'open' });
    if (open) {
      for (const b of this.bots.slice(0, 5 + Math.floor(Math.random() * 6))) await this.engine.enterGiveaway(b, String(open._id));
      if (now > this.drawAt) await this.engine.drawGiveaway(this.host, String(open._id));
    } else if (this.sinceDraw >= 3) {
      await this.engine.openGiveaway(this.host, String(this.show._id), pick(Math.random, ['One sealed 2025 Prizm pack', 'Free shipping on your next box', 'A PSA 9 rookie slab']));
      this.sinceDraw = -4; this.drawAt = now + 75_000;
    }
  }
}

export async function startDemo(engine: Engine) {
  if (process.env.DEMO !== '1' || stripeEnabled()) return;
  const d = (await cols()).settings as unknown as import('mongodb').Collection<{ _id: string; v: number; at: Date }>;
  const fresh = async () => {
    const m = await d.findOne({ _id: 'demo' });
    // Rebuild after a version change, and every few days so dates like "shipped yesterday" stay true.
    if (m?.v === VERSION && Date.now() - m.at.getTime() < 4 * DAY) { await rollShows(); return false; }
    await build();
    await d.updateOne({ _id: 'demo' }, { $set: { v: VERSION, at: new Date() } }, { upsert: true });
    return true;
  };
  await new DemoShow(engine).start(await fresh());
  setInterval(() => void rollShows().catch((e) => console.error('demo', e)), 10 * 60_000);
  console.log('Demo data and the example live show are on (DEMO=1).');
}
