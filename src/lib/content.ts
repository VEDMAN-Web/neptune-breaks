import 'server-only';
import { unstable_cache, revalidateTag } from 'next/cache';
import { db } from './db';

/**
 * Site content that the admin panel edits: every headline, text block, label, list and SEO field.
 * Live data (shows, spots, bids, singles, sales) comes from the database, not from here.
 * The defaults below are what the site shows until an admin saves a change.
 */
type Link = { label: string; href: string };
type QA = { q: string; a: string };
type Seo = { title: string; description: string; image: string; noindex?: boolean };

export const CONTENT_DEFAULTS = {
  site: {
    /** Colour theme for the whole site. Only an admin changes it; visitors get no switch. */
    theme: 'light' as 'light' | 'dark',
    name: 'Neptune Breaks',
    tagline: 'Pick your team live and keep every card pulled for it.',
    nav: [
      { label: 'Live', href: '/live' },
      { label: 'Breaks', href: '/breaks' },
      { label: 'Shop', href: '/shop' },
      { label: 'Your wins', href: '/wins' },
      { label: 'Sell', href: '/sell' },
    ] as Link[],
    searchPlaceholder: 'Search cards',
    footerBlurb: 'Live sports card breaks and graded singles. You bid on a named team, and every card pulled for it ships to you. 18+ only for bidding and buying.',
    footerColumns: [
      { title: 'Buy', links: [{ label: 'Watch live', href: '/live' }, { label: 'Break schedule', href: '/breaks' }, { label: 'Graded singles', href: '/shop' }, { label: 'Football cards', href: '/shop/football' }, { label: 'Basketball cards', href: '/shop/basketball' }, { label: 'Baseball cards', href: '/shop/baseball' }, { label: 'Soccer cards', href: '/shop/soccer' }] },
      { title: 'Help', links: [{ label: 'How card breaks work', href: '/how-card-breaks-work' }, { label: 'Bidding rules', href: '/rules' }, { label: 'When am I charged?', href: '/rules#charges' }, { label: 'Shipping', href: '/rules#shipping' }, { label: 'Fair giveaways', href: '/rules#fair' }, { label: 'Contact', href: 'mailto:help@neptunebreaks.com' }] },
      { title: 'Sellers', links: [{ label: 'Sell on Neptune', href: '/sell' }, { label: 'Seller agreement', href: '/rules#sellers' }, { label: 'Terms', href: '/rules#terms' }, { label: 'Privacy', href: '/rules#privacy' }] },
    ] as { title: string; links: Link[] }[],
    social: [] as Link[],
    returnsShort: '14 days if not as shown',
    cardTrust: ['Stripe checkout', 'Tracked shipping', '14-day returns if not as shown'],
    shopTitle: 'Graded cards, ready to ship',
    shopText: 'No waiting for a break. Pick the exact card in the photo, pay once, and it ships with tracking.',
    showRules: [
      'Each team is auctioned live, one at a time. The highest bid when the clock hits zero wins it.',
      'Every card pulled for your team is yours: base, inserts, parallels and autographs.',
      'A bid in the last 5 seconds puts the clock back to 5, so nobody can snipe you at the buzzer.',
      'Your card is charged once, after the show. All your wins ship in one box.',
    ],
    contactEmail: 'help@neptunebreaks.com',
  },
  home: {
    liveBadge: 'Live',
    heroLine1: 'Pick your team.',
    heroLine2: 'Keep every card.',
    heroText: 'Bid on a named team in a live card break. Every card pulled for that team ships to you, from base to autographs. You pay once, when the show ends.',
    heroCta: 'Join the live show',
    heroCtaIdle: 'See the schedule',
    heroCta2: 'Shop singles',
    trust: ['Checkout by Stripe', 'One box per show', 'Base cards ship too'],
    stats: [
      { value: 'live', label: 'people watching right now' },
      { value: '30', label: 'teams up for grabs in one break' },
      { value: '1', label: 'charge and one box per show' },
      { value: '0', label: 'paid spins or mystery spots, ever' },
    ] as { value: string; label: string }[],
    nextEyebrow: 'This week',
    nextTitle: 'Breaks worth staying up for',
    nextLink: 'Full schedule',
    boardTitle: 'Is your team still open?',
    boardText: 'All 30 teams are listed before the first pack is opened. Sold teams light up with the winning price. The shimmering one is taking bids.',
    boardCta: 'Bid on your team',
    singlesEyebrow: 'The store',
    singlesTitle: 'Skip the break. Buy the card.',
    singlesSports: ['All', 'Basketball', 'Football', 'Baseball', 'Soccer'],
    singlesLink: 'Shop all {n} singles',
    stepsEyebrow: 'How a team break works',
    stepsTitle: 'From sealed box to your mailbox',
    steps: [
      { title: 'Find your team', text: 'The boxes and every team are posted before the show starts.' },
      { title: 'Bid in one tap', text: 'Or set a max, and we bid for you only as high as needed.' },
      { title: 'Watch the rip', text: 'Every pack is opened on camera while you watch and chat.' },
      { title: 'Get every card', text: 'Everything you won in the show arrives in one tracked box.' },
    ] as { title: string; text: string }[],
    fairEyebrow: 'Fair by design',
    fairTitle: 'You always know what you are bidding on',
    fairCards: [
      { title: 'Giveaways you can check yourself', text: 'We lock a code before entries close and publish it after the draw. Run the numbers and you get the same winner.', link: 'Check a draw' },
      { title: 'Dallas means Dallas', text: 'Every spot is a named team. Paid spins, mystery spots and random teams are banned here.', link: '' },
      { title: 'Win ten spots, pay once', text: 'Your saved card is charged one time after the show, with one shipping fee for the whole box.', link: '' },
    ] as { title: string; text: string; link: string }[],
    fairReceipt: [
      { label: 'Kansas City spot', value: '$31.00' },
      { label: 'Dallas spot', value: '$86.00' },
      { label: 'Shipping, one box', value: '$6.00' },
      { label: 'Charged after the show', value: '$123.00' },
    ] as { label: string; value: string }[],
    sellEyebrow: 'Partner sellers',
    sellTitle1: 'You run the break.',
    sellTitle2: 'We run the checkout.',
    sellText: 'Spots, bids and buyers sit in one host console. Winners are charged when you end the show, and you are paid after delivery.',
    sellCta: 'Apply to sell',
    sellCta2: 'See how it works',
    faqEyebrow: 'Questions',
    faqTitle: 'Before your first bid',
    faqHelp: 'New to breaks? Start with the beginner guide, or read the full',
    faqs: [
      { q: 'What is a card break?', a: 'A host opens sealed boxes of sports cards on a live stream, and buyers split what comes out. On Neptune Breaks you bid on a named team, so you know which cards are yours before a pack is touched.' },
      { q: 'What do I get if I win a team?', a: 'Every card pulled for that team in the break: base, inserts, parallels, memorabilia and autographs. Base cards ship too, at no extra cost.' },
      { q: 'What if my team gets no big hits?', a: 'You still get every card pulled for your team, but a hit is never promised. In a small break a team can come up light or even empty, so bid what the spot is worth to you.' },
      { q: 'When am I charged?', a: 'You save a card with your first bid and nothing is taken then. When the show ends you are charged once for everything you won, plus one shipping fee.' },
      { q: 'Can someone snipe me at the last second?', a: 'A bid in the last 5 seconds puts the clock back to 5 seconds, so you always get a chance to answer. Sudden-death items are marked and do not add time.' },
      { q: 'How does a max bid work?', a: 'Tell us the most you would pay. We bid for you one step at a time and stop at your max. Other bidders and the seller never see the number.' },
      { q: 'How does shipping work?', a: 'All your wins from one show ship together with tracking. Buy a single from the same seller before the box is packed and it rides along free.' },
      { q: 'Who can bid?', a: 'Anyone 18 or older in the US with a saved card. Watching is free, and so is entering giveaways.' },
    ] as QA[],
  },
  /** Home page showcase: the animated example data from the approved design (not live data). */
  homeDemo: {
    images: [
      '/img/cards/2025-aurora-andre-duval-psa-10-front.webp', '/img/cards/2025-summit-jordan-pierce-psa-10-front.webp', '/img/cards/2023-aurora-jalen-calloway-psa-10-front.webp',
      '/img/cards/2024-summit-owen-tate-psa-9-front.webp', '/img/cards/2025-halo-nico-alvarez-psa-10-front.webp', '/img/cards/2024-aurora-ryan-hollis-psa-10-front.webp',
      '/img/cards/2024-halo-devon-kim-psa-9-front.webp', '/img/cards/2025-halo-chase-donovan-psa-10-front.webp', '/img/cards/2024-eclipse-quinn-harper-psa-10-front.webp',
      '/img/cards/2025-aurora-rashad-vaughn-psa-10-front.webp', '/img/cards/2023-vertex-tre-banks-psa-10-front.webp', '/img/cards/2025-halo-sam-okafor-psa-9-front.webp',
    ],
    liveBanner: 'Andrew & Mirna are breaking 2025 Prizm Hobby',
    stageTitle: 'Prizm Hobby · Team break #3',
    watching: 12400,
    teams: ['Dallas', 'Green Bay', 'Kansas City', 'Buffalo', 'Detroit', 'Philadelphia', 'San Francisco', 'Miami'],
    bidders: ['@ana', '@jt_rips', '@mike', '@dee', '@sam'],
    ticker: [
      { name: 'Dallas spot', price: '$86', who: '@jt_rips' }, { name: '2024 Halo Devon Kim', price: '$238', who: '@ana' }, { name: 'Green Bay spot', price: '$54', who: '@mike' },
      { name: 'Kansas City spot', price: '$131', who: '@dee' }, { name: '2025 Summit Jordan Pierce', price: '$640', who: '@sam' }, { name: 'Buffalo spot', price: '$72', who: '@ana' },
      { name: 'Philadelphia spot', price: '$95', who: '@slabqueen' }, { name: '2025 Halo Nico Alvarez', price: '$320', who: '@mvp_mo' }, { name: 'Detroit spot', price: '$80', who: '@tealdeck' },
      { name: '2024 Summit Owen Tate', price: '$345', who: '@cardinal_kay' }, { name: 'San Francisco spot', price: '$121', who: '@jt_rips' }, { name: 'Miami spot', price: '$67', who: '@raffy' },
    ] as { name: string; price: string; who: string }[],
    shows: [
      { when: 'LIVE NOW', kind: 'Team break', title: '2025 Prizm Hobby, team break #3', host: 'Neptune Breaks', startsInSec: -1, cards: [8, 2, 10] },
      { when: 'TONIGHT · 8 PM', kind: 'Case break', title: '2025 Topps Chrome, 12-box case', host: 'Neptune Breaks', startsInSec: 8073, cards: [10, 9, 11] },
      { when: 'TOMORROW · 6 PM', kind: 'Singles auction', title: 'Graded rookies, PSA 10 night', host: 'Lakeside Slabs', startsInSec: 89073, cards: [0, 1, 4] },
      { when: 'FRI · 7 PM', kind: 'Team break', title: 'Select Football Hobby, 6 boxes', host: 'Coastline Cards', startsInSec: 177273, cards: [11, 2, 9] },
      { when: 'SAT · 5 PM', kind: 'Team break', title: 'Bowman Baseball jumbo, 4 boxes', host: 'Harbor Hobby', startsInSec: 256473, cards: [7, 5, 3] },
      { when: 'SAT · 8 PM', kind: 'Case break', title: 'Chrome Basketball case, pick your team', host: 'Ridgeline Rips', startsInSec: 267273, cards: [6, 1, 0] },
      { when: 'SUN · 11 AM', kind: 'Free giveaways', title: 'Sunday giveaway stream', host: 'Neptune Breaks', startsInSec: 321273, cards: [5, 4, 2] },
    ] as { when: string; kind: string; title: string; host: string; startsInSec: number; /** Which pictures from `images` to show, by position. */ cards?: number[] }[],
    boardLabel: 'Live now · Prizm Hobby, team break #3',
    singles: [
      { sport: 'Basketball', img: 0, title: '2025 Aurora Andre Duval Gold /10', grade: 'PSA 10', price: '$1,250' },
      { sport: 'Basketball', img: 1, title: '2025 Summit Jordan Pierce /50 RC', grade: 'PSA 10', price: '$640' },
      { sport: 'Football', img: 2, title: '2023 Aurora Jalen Calloway RC', grade: 'PSA 10', price: '$412' },
      { sport: 'Baseball', img: 3, title: '2024 Summit Owen Tate Gold /10', grade: 'PSA 9', price: '$345' },
      { sport: 'Soccer', img: 4, title: '2025 Halo Nico Alvarez /25 RC', grade: 'PSA 10', price: '$320' },
      { sport: 'Baseball', img: 5, title: '2024 Aurora Ryan Hollis /75 RC', grade: 'PSA 10', price: '$275' },
      { sport: 'Basketball', img: 6, title: '2024 Halo Devon Kim Green RC', grade: 'PSA 9', price: '$238' },
      { sport: 'Baseball', img: 7, title: '2025 Halo Chase Donovan Green /75 RC', grade: 'PSA 10', price: '$226' },
      { sport: 'Football', img: 8, title: '2024 Eclipse Quinn Harper Gold /99', grade: 'PSA 10', price: '$210' },
      { sport: 'Soccer', img: 4, title: '2024 Halo Nico Alvarez Silver', grade: 'RAW', price: '$64' },
    ] as { sport: string; img: number; title: string; grade: string; price: string }[],
    singlesTotal: 24,
    lockCode: '7f3a9c21e84b06d5f2a17c93be4d0a68',
  },
  breaks: {
    title: 'Live card break schedule',
    text: 'Every upcoming break, with the boxes and teams posted before the show. Set a reminder and we ping you when it goes live.',
    empty: 'The next shows are being planned. Follow a seller and you will hear first.',
  },
  /** Shop pages by sport: /shop/football and so on. */
  shopSports: {
    football: { sport: 'Football', title: 'Football cards', text: 'Rookies, numbered parallels and graded slabs. The photo is the exact card you get.', seoTitle: 'Football Cards for Sale, PSA & BGS Graded', seoText: 'Buy graded and raw football card singles: rookies, numbered parallels and PSA 10 slabs. Front, back and slab photos, tracked shipping.' },
    basketball: { sport: 'Basketball', title: 'Basketball cards', text: 'From first-year rookies to gold parallels numbered to 10, photographed front and back.', seoTitle: 'Basketball Cards for Sale, PSA & BGS Graded', seoText: 'Buy graded and raw basketball card singles, from rookie cards to parallels numbered to 10. Real photos, one price, tracked shipping.' },
    baseball: { sport: 'Baseball', title: 'Baseball cards', text: 'Prospects, rookies and low-numbered color for team and player collectors.', seoTitle: 'Baseball Cards for Sale, PSA & BGS Graded', seoText: 'Buy graded and raw baseball card singles: rookies, prospects and numbered parallels. See the exact card before you pay. Tracked shipping.' },
    soccer: { sport: 'Soccer', title: 'Soccer cards', text: 'Rookies and short prints from the world game, graded or raw.', seoTitle: 'Soccer Cards for Sale, PSA & BGS Graded', seoText: 'Buy graded and raw soccer card singles, including rookies and numbered parallels. Front and back photos, tracked shipping from the US.' },
  } as Record<string, { sport: string; title: string; text: string; seoTitle: string; seoText: string }>,
  /** The beginner guide at /how-card-breaks-work. */
  guide: {
    title: 'How card breaks work',
    intro: 'A card break splits sealed boxes between a group of buyers. A host opens the boxes on a live stream, and each buyer gets the cards tied to their spot. It is a way to chase cards from expensive boxes for the price of one team.',
    stepsTitle: 'A team break, start to finish',
    steps: [
      { title: 'The break is posted', text: 'You see which boxes will be opened, how many, and the full list of teams. Nothing is hidden behind a spin.' },
      { title: 'Teams are auctioned live', text: 'The host puts one team on the block at a time, usually for about 15 seconds. The highest bid wins that team.' },
      { title: 'The boxes are opened on camera', text: 'You watch every pack get opened. Cards are sorted by the team printed on the card.' },
      { title: 'You are charged once', text: 'When the show ends, your saved card pays for all your wins plus one shipping fee.' },
      { title: 'Your box ships', text: 'Every card from your teams goes in one tracked box, base cards included.' },
    ] as { title: string; text: string }[],
    formatsTitle: 'Break formats compared',
    formatsText: 'You will see these names across the hobby. Neptune Breaks runs pick your team auctions only.',
    formats: [
      { name: 'Pick your team (PYT)', how: 'You choose a named team and get its cards', here: 'Yes, by live auction' },
      { name: 'Random team', how: 'Spots cost the same and teams are drawn afterwards', here: 'Not allowed' },
      { name: 'Hit draft', how: 'Buyers take turns picking from the hits', here: 'Not offered' },
      { name: 'Personal break', how: 'One buyer pays for the whole box', here: 'Not offered' },
    ] as { name: string; how: string; here: string }[],
    priceTitle: 'What decides the price of a team?',
    priceText: 'Demand. Teams with star rookies or a deep checklist cost more, because more people want them. A team with few cards in the set can go for the opening bid. Check the set checklist before the show and decide your limit while you are calm.',
    tipsTitle: 'Five habits of smart bidders',
    tips: [
      'Watch one full show before you bid. It is free.',
      'Look up how many cards your team has in the set.',
      'Set a max bid and walk away from the button.',
      'Star two or three teams, so one bidding war does not end your night.',
      'Bid what the spot is worth with no hit at all.',
    ] as string[],
    wordsTitle: 'Break words, in plain English',
    words: [
      { q: 'Base', a: 'The standard cards that make up most of a set.' },
      { q: 'Break or rip', a: 'Opening sealed packs, boxes or cases.' },
      { q: 'Case break', a: 'A break of a full sealed case, often 12 boxes.' },
      { q: 'Hit', a: 'An autograph, a memorabilia card or a low-numbered card.' },
      { q: 'Hobby box', a: 'A box sold to card shops, usually with better odds for hits than retail.' },
      { q: 'Numbered card', a: 'A card stamped with its print run. 04/10 is the fourth of ten.' },
      { q: 'Parallel', a: 'The same card in a rarer color or finish.' },
      { q: 'Raw', a: 'A card that has not been graded.' },
      { q: 'RC', a: 'Rookie card, from a player\'s first licensed year.' },
      { q: 'Slab', a: 'The sealed case a grading company puts around a graded card.' },
    ] as QA[],
    cta: 'See the next breaks',
  },
  sell: {
    line1: 'You run the break.',
    line2: 'We run the checkout.',
    text: 'Bring your boxes and your buyers. The auction clock, the winner list, the card charges and the payouts are handled.',
    points: [
      { title: 'Sell 30 spots without a spreadsheet', text: 'Pick a team, press start, and the console tracks every bid and winner.', img: '/img/site/studio.webp' },
      { title: 'Stop chasing payments', text: 'Every bidder has a card on file. Winners are charged when you end the show.', img: '/img/site/box-aurora.webp' },
      { title: 'Keep selling between shows', text: 'List graded singles in your own shop. They ship free with a buyer\'s open box.', img: '/img/cards/2023-aurora-jalen-calloway-psa-10-slab.webp' },
    ] as { title: string; text: string; img: string }[],
    joinText: 'Join free first, then apply in three short steps.',
  },
  join: {
    eyebrow: 'Free to join',
    line1: 'Pick your team.',
    line2: 'Keep every card.',
    perks: ['Watch every show for free', 'Get a ping when your starred team is on the block', 'Pay once per show, for one box'],
    fine: 'By joining you agree to the terms and bidding rules.',
    ageNote: '18+ only for bidding and buying.',
  },
  seo: {
    siteUrl: 'https://neptunebreaks.com',
    titleTemplate: '%s | Neptune Breaks',
    defaultImage: '/img/site/og.jpg',
    twitter: '',
    pages: {
      home: { title: 'Live Card Breaks: Pick Your Team | Neptune Breaks', description: 'Bid on a named team in live sports card breaks and keep every card pulled for it. One charge and one box per show. Free to watch.', image: '' },
      breaks: { title: 'Live Card Break Schedule', description: 'Upcoming live card breaks for football, basketball and baseball. See the boxes and open teams, then set a reminder for the show.', image: '' },
      shop: { title: 'Graded Sports Cards for Sale, PSA & BGS', description: 'Shop graded and raw sports card singles. See the front, back and slab of the exact card you get. One price, tracked shipping.', image: '' },
      guide: { title: 'How Card Breaks Work: Beginner Guide', description: 'What a card break is, how pick your team auctions work, what you get, what sets the price, and the words breakers use.', image: '' },
      rules: { title: 'Bidding Rules, Charges and Shipping', description: 'How live bids, late bids and max bids work, when your card is charged, how wins ship, and how to check a giveaway draw.', image: '' },
      sell: { title: 'Sell Card Breaks Live', description: 'Run live team breaks with a host console, automatic charges when the show ends and payouts after delivery. Apply in three steps.', image: '' },
      join: { title: 'Join Free', description: 'Sign in with an email code to bid live, follow sellers and track your wins.', image: '', noindex: true },
    } as Record<string, Seo>,
  },
};

export type Content = typeof CONTENT_DEFAULTS;
export type ContentKey = keyof Content;
export const CONTENT_KEYS = Object.keys(CONTENT_DEFAULTS) as ContentKey[];

interface ContentDoc { _id: string; data: Record<string, unknown>; updatedAt: Date; updatedBy: string | null }

/** Keep saved values only where they have the same type as the default; anything else falls back. */
function merge<T>(def: T, saved: unknown): T {
  if (saved === undefined || saved === null) return def;
  if (Array.isArray(def)) return (Array.isArray(saved) ? saved : def) as T;
  if (typeof def === 'object' && def !== null) {
    if (typeof saved !== 'object' || Array.isArray(saved)) return def;
    const out: Record<string, unknown> = { ...(saved as Record<string, unknown>) };
    for (const k of Object.keys(def as object)) out[k] = merge((def as Record<string, unknown>)[k], (saved as Record<string, unknown>)[k]);
    return out as T;
  }
  return (typeof saved === typeof def ? saved : def) as T;
}

const load = unstable_cache(
  async (key: ContentKey) => {
    const doc = await (await db()).collection<ContentDoc>('content').findOne({ _id: key });
    return doc?.data ?? null;
  },
  ['content'],
  { tags: ['content'], revalidate: 300 },
);

export async function getContent<K extends ContentKey>(key: K): Promise<Content[K]> {
  let saved: unknown = null;
  try { saved = await load(key); } catch { /* database down: show the defaults rather than an error page */ }
  return merge(CONTENT_DEFAULTS[key], saved);
}

export async function saveContent(key: ContentKey, data: unknown, by: string | null) {
  const clean = merge(CONTENT_DEFAULTS[key], data);
  await (await db()).collection<ContentDoc>('content').updateOne({ _id: key }, { $set: { data: clean as Record<string, unknown>, updatedAt: new Date(), updatedBy: by } }, { upsert: true });
  revalidateTag('content');
  return clean;
}

export async function seoFor(page: string) {
  const seo = await getContent('seo');
  return { seo, page: seo.pages[page] ?? null };
}
