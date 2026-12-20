import 'dotenv/config';
import { readFileSync, existsSync } from 'node:fs';
import { cols, ObjectId, type Listing, type Show, type Spot } from '../src/lib/db';

type CatalogCard = { slug: string; player: string; sport: Listing['sport']; team: string; color: string; set: string; year: number; no: number; parallel: string; serial: string | null; rookie: boolean; grade: string; price: number };
const manifest = JSON.parse(readFileSync(new URL('./assets/manifest.json', import.meta.url), 'utf8')) as Record<string, CatalogCard>;
const pics = (slug: string, graded: boolean) => [`/img/cards/${slug}-front.webp`, `/img/cards/${slug}-back.webp`, ...(graded ? [`/img/cards/${slug}-slab.webp`] : [])]
  .filter((p) => existsSync(new URL(`../public${p}`, import.meta.url)));

/**
 * Demo data: the Neptune Breaks seller, Andrew's host login and a few shows.
 * Safe to run again: it wipes the demo shows and their auctions, orders and chat first.
 */
const TEAMS: Array<[string, string, string]> = [
  ['ARI', 'Arizona', '#97233F'], ['ATL', 'Atlanta', '#A71930'], ['BAL', 'Baltimore', '#241773'], ['BUF', 'Buffalo', '#00338D'],
  ['CAR', 'Carolina', '#0085CA'], ['CHI', 'Chicago', '#0B162A'], ['CIN', 'Cincinnati', '#FB4F14'], ['CLE', 'Cleveland', '#311D00'],
  ['DAL', 'Dallas', '#003594'], ['DEN', 'Denver', '#FB4F14'], ['DET', 'Detroit', '#0076B6'], ['GB', 'Green Bay', '#203731'],
  ['HOU', 'Houston', '#03202F'], ['IND', 'Indianapolis', '#002C5F'], ['JAX', 'Jacksonville', '#006778'], ['KC', 'Kansas City', '#C8102E'],
  ['LV', 'Las Vegas', '#232323'], ['LAC', 'LA (AFC)', '#0080C6'], ['LAR', 'LA (NFC)', '#003594'], ['MIA', 'Miami', '#008E97'],
  ['MIN', 'Minnesota', '#4F2683'], ['NE', 'New England', '#002244'], ['NO', 'New Orleans', '#9F8958'], ['NYJ', 'NY (AFC)', '#125740'],
  ['NYG', 'NY (NFC)', '#0B2265'], ['PHI', 'Philadelphia', '#004C54'], ['PIT', 'Pittsburgh', '#101820'], ['SF', 'San Francisco', '#AA0000'],
  ['SEA', 'Seattle', '#002244'], ['TB', 'Tampa Bay', '#D50A0A'], ['TEN', 'Tennessee', '#0C2340'], ['WAS', 'Washington', '#5A1414'],
];
const spots: Spot[] = TEAMS.map(([key, name, color]) => ({ key, name, color }));

const HOST_EMAIL = process.env.SEED_HOST_EMAIL || 'host@neptunebreaks.test';

async function main() {
  const c = await cols();
  const seller = await c.sellers.findOneAndUpdate(
    { slug: 'neptune-breaks' },
    { $setOnInsert: { _id: new ObjectId(), slug: 'neptune-breaks', name: 'Neptune Breaks', city: 'Temecula, CA', verified: true, createdAt: new Date() } },
    { upsert: true, returnDocument: 'after' },
  );
  if (!seller) throw new Error('seller upsert failed');
  await c.sellers.updateOne({ _id: seller._id }, { $set: { banner: '/img/site/studio.webp', bio: 'Team breaks, case breaks and graded singles, live from Temecula, CA.' } });
  const coast = await c.sellers.findOneAndUpdate(
    { slug: 'coastline-cards' },
    { $setOnInsert: { _id: new ObjectId(), slug: 'coastline-cards', name: 'Coastline Cards', city: 'San Diego, CA', verified: true, banner: '/img/site/field.webp', bio: 'Graded rookies and low-numbered parallels.', createdAt: new Date() } },
    { upsert: true, returnDocument: 'after' },
  );
  if (!coast) throw new Error('seller upsert failed');

  await c.users.updateOne(
    { email: HOST_EMAIL },
    {
      $set: { role: 'seller', sellerId: seller._id, username: 'neptune', dob: '1990-01-01', agreedAt: new Date(), spendLimitCents: null },
      $setOnInsert: { _id: new ObjectId(), email: HOST_EMAIL, card: null, reminders: [], stars: {}, createdAt: new Date() },
    },
    { upsert: true },
  );

  const old = await c.shows.find({ sellerId: { $in: [seller._id, coast._id] } }).project({ _id: 1 }).toArray();
  const ids = old.map((s) => s._id);
  await Promise.all([
    c.items.deleteMany({ showId: { $in: ids } }), c.bids.deleteMany({ showId: { $in: ids } }), c.chat.deleteMany({ showId: { $in: ids } }),
    c.orders.deleteMany({ showId: { $in: ids } }), c.giveaways.deleteMany({ showId: { $in: ids } }),
  ]);
  await c.shows.deleteMany({ _id: { $in: ids } });
  await c.listings.deleteMany({ sellerId: { $in: [seller._id, coast._id] } });
  await c.orders.deleteMany({ sellerId: { $in: [seller._id, coast._id] } });

  const cards = Object.values(manifest);
  const listings: Listing[] = cards.map((k, i) => ({
    _id: new ObjectId(), slug: k.slug, sellerId: i % 4 === 3 ? coast._id : seller._id,
    title: `${k.year} ${k.set} ${k.player}${k.parallel !== 'base' ? ` ${k.parallel[0].toUpperCase()}${k.parallel.slice(1)}` : ''}${k.serial ? ` ${k.serial}` : ''}${k.rookie ? ' RC' : ''}`,
    player: k.player, sport: k.sport, year: k.year, set: k.set, grade: k.grade, priceCents: k.price, status: 'active',
    art: `linear-gradient(160deg,${k.color},#16173A)`, photos: pics(k.slug, k.grade !== 'Raw'),
    description: `${k.player}, ${k.team}. Card #${k.no}${k.serial ? `, numbered ${k.serial}` : ''}. ${k.grade === 'Raw' ? 'Raw, pulled from a sealed pack and sleeved right away.' : `Graded ${k.grade}.`}`,
    createdAt: new Date(Date.now() - i * 3_600_000), soldAt: null,
  }));
  await c.listings.insertMany(listings);

  const day = 86_400_000;
  const at = (days: number, hourPT: number) => {
    const d = new Date(Date.now() + days * day);
    d.setUTCHours(hourPT + 8, 0, 0, 0); // PT = UTC-8 in winter
    return d;
  };
  const base = { sellerId: seller._id, videoUrl: null, remindedCount: 0, endedAt: null, createdAt: new Date() };
  const cover = (slug: string) => `/img/shows/${slug}.webp`;
  const shows: Show[] = [
    { ...base, _id: new ObjectId(), slug: 'prizm-hobby-break-3', cover: cover('prizm-hobby-break-3'), title: '2025 Prizm Hobby, team break #3', format: 'team', startsAt: new Date(), status: 'scheduled', boxNote: '12 packs per box · 1 auto · sealed on camera', art: 'linear-gradient(160deg,#3C8DF0,#1A3F90)', spots },
    { ...base, _id: new ObjectId(), slug: 'select-football-6-boxes', cover: cover('select-football-6-boxes'), title: 'Select Football Hobby, 6 boxes', format: 'team', startsAt: at(2, 19), status: 'scheduled', boxNote: '12 packs per box · 1 auto · 1 memorabilia', art: 'linear-gradient(160deg,#18A999,#0B5F57)', spots, remindedCount: 0 },
    { ...base, _id: new ObjectId(), slug: 'chrome-basketball-case', cover: cover('chrome-basketball-case'), title: 'Chrome Basketball case, pick your team', format: 'team', startsAt: at(3, 18), status: 'scheduled', boxNote: '12 boxes · sealed on camera', art: 'linear-gradient(160deg,#C04BD8,#6B1F86)', spots },
    { ...base, _id: new ObjectId(), slug: 'sunday-giveaway-stream', cover: cover('sunday-giveaway-stream'), title: 'Sunday giveaway stream', format: 'singles', startsAt: at(6, 11), status: 'scheduled', boxNote: 'Free giveaways all show', art: 'linear-gradient(160deg,#E8B33A,#8A5A0B)', spots: [] },
  ];
  await c.shows.insertMany(shows);
  console.log(`Seeded 2 sellers, host ${HOST_EMAIL}, ${shows.length} shows, ${listings.length} cards.`);
  process.exit(0);
}
main().catch((e) => { console.error(e); process.exit(1); });
