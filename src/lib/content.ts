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
    tagline: 'Live card breaks, auctions and a singles store.',
    nav: [
      { label: 'Live', href: '/#next' },
      { label: 'Breaks', href: '/#next' },
      { label: 'Shop', href: '/shop' },
      { label: 'Your wins', href: '/wins' },
      { label: 'Sell', href: '/sell' },
    ] as Link[],
    searchPlaceholder: 'Search cards',
    footerBlurb: 'Live card breaks, auctions and a singles store. 18+ only for bidding and buying. No paid-chance spins or mystery prizes.',
    footerColumns: [
      { title: 'Buy', links: [{ label: 'Live now', href: '/#next' }, { label: 'Upcoming breaks', href: '/#next' }, { label: 'Shop singles', href: '/shop' }, { label: 'Fair giveaways', href: '/rules#fair' }] },
      { title: 'Help', links: [{ label: 'Bidding rules', href: '/rules' }, { label: 'When am I charged?', href: '/rules#charges' }, { label: 'Shipping', href: '/rules#shipping' }, { label: 'Contact', href: 'mailto:help@neptunebreaks.com' }] },
      { title: 'Sellers', links: [{ label: 'Sell on Neptune', href: '/sell' }, { label: 'Seller agreement', href: '/rules#sellers' }, { label: 'Terms', href: '/rules#terms' }, { label: 'Privacy', href: '/rules#privacy' }] },
    ] as { title: string; links: Link[] }[],
    social: [] as Link[],
    returnsShort: '14 days if not as shown',
    cardTrust: ['Stripe checkout', 'Tracked shipping', 'Card slab sealed'],
    shopTitle: 'Shop graded singles',
    showRules: [
      'Each team spot is auctioned live. Highest bid wins. Late bids add 5 seconds.',
      "Every card from your team's packs is yours. Base, inserts and hits.",
      'You are charged once when the show ends. All wins ship in one box.',
    ],
    contactEmail: 'help@neptunebreaks.com',
  },
  home: {
    liveBadge: 'Live',
    heroLine1: 'Bid live.',
    heroLine2: 'Win the card.',
    heroText: 'Live card breaks, auctions and a singles store from the Neptune Breaks studio. Bid from your phone in one tap. Every bid is decided in the order it arrives.',
    heroCta: 'Join the live show',
    heroCtaIdle: 'See the schedule',
    heroCta2: 'Shop singles',
    trust: ['Secure checkout by Stripe', 'One shipment per show', 'Every spot named first'],
    stats: [
      { value: 'live', label: 'people watching right now' },
      { value: '30', label: 'named spots in a team break' },
      { value: '1', label: 'box for all your wins per show' },
      { value: '0', label: 'paid spins or mystery spots, ever' },
    ] as { value: string; label: string }[],
    nextEyebrow: 'This week',
    nextTitle: 'Up next',
    nextLink: 'Full schedule',
    boardTitle: 'The spot board',
    boardText: 'Every team is named before the break. Watch spots sell in real time. Each sold spot lights up in its own colour, and the shimmering one is on the block.',
    boardCta: 'Bid on a spot',
    singlesEyebrow: 'The store',
    singlesTitle: 'Fresh singles',
    singlesSports: ['All', 'Basketball', 'Football', 'Baseball', 'Soccer'],
    singlesLink: 'Shop all {n} singles',
    stepsEyebrow: 'How a team break works',
    stepsTitle: 'Four steps to your door',
    steps: [
      { title: 'See the spot list', text: 'Box contents and every team are shown before the break starts.' },
      { title: 'Bid on your team', text: 'One tap, or set a max bid. Late bids add time.' },
      { title: 'Watch the rip', text: 'Every card for your team is opened live on camera.' },
      { title: 'Get one box', text: 'Charged once after the show. All your hits ship together.' },
    ] as { title: string; text: string }[],
    fairEyebrow: 'Fair by design',
    fairTitle: 'Nothing hidden. Nothing random you pay for.',
    fairCards: [
      { title: 'Provably fair giveaways', text: 'Each draw is locked with a code before entries close. Anyone can check it after.', link: 'Check a draw' },
      { title: 'No paid spins, ever', text: 'No mystery spots and no wheels you pay to turn. You always know what you bid on.', link: '' },
      { title: 'One charge, after the show', text: 'Win as many spots as you like. Your saved card is charged once, with one shipping fee.', link: '' },
    ] as { title: string; text: string; link: string }[],
    fairReceipt: [
      { label: 'Kansas City spot', value: '$31.00' },
      { label: 'Dallas spot', value: '$86.00' },
      { label: 'Shipping, one box', value: '$6.00' },
      { label: 'Charged after the show', value: '$123.00' },
    ] as { label: string; value: string }[],
    sellEyebrow: 'Partner sellers',
    sellTitle1: 'Stream your breaks',
    sellTitle2: 'on Neptune',
    sellText: 'Your own show page and followers, labels from your dashboard, payouts after delivery.',
    sellCta: 'Apply to sell',
    sellCta2: 'See the studio',
    faqEyebrow: 'Questions',
    faqTitle: 'Good to know',
    faqHelp: 'Still stuck? Ask in the live chat, or read the full',
    faqs: [
      { q: 'What is a team break?', a: 'A sealed box is opened live. You buy a named team spot, and every card for that team in the box is yours.' },
      { q: 'When am I charged?', a: 'Your card is saved when you first bid. You are charged once, after the show ends, for everything you won plus one shipping fee.' },
      { q: 'How do late bids work?', a: 'Any bid in the last few seconds adds 5 more seconds, so nobody gets sniped.' },
      { q: 'How does shipping work?', a: 'All your wins from one show ship together in one box, with tracking sent to your email.' },
      { q: 'Who can bid?', a: 'Anyone 18 or older in the US with a saved card. Watching is free for everyone.' },
    ] as QA[],
  },
  /** Home page showcase: the animated example data from the approved design (not live data). */
  homeDemo: {
    images: [
      '/img/cards/2025-aurora-andre-duval-psa-10-front.webp', '/img/cards/2025-summit-jordan-pierce-psa-10-front.webp', '/img/cards/2023-aurora-jalen-calloway-psa-10-front.webp',
      '/img/cards/2024-summit-owen-tate-psa-9-front.webp', '/img/cards/2025-halo-nico-alvarez-psa-10-front.webp', '/img/cards/2024-aurora-ryan-hollis-psa-10-front.webp',
      '/img/cards/2024-halo-devon-kim-psa-9-front.webp', '/img/cards/2025-halo-chase-donovan-psa-10-front.webp', '/img/cards/2024-eclipse-quinn-harper-psa-10-front.webp',
    ],
    liveBanner: 'Andrew & Mirna are breaking 2025 Prizm Hobby',
    stageTitle: 'Prizm Hobby · Team break #3',
    watching: 12400,
    teams: ['Dallas', 'Green Bay', 'Kansas City', 'Buffalo', 'Detroit', 'Philadelphia', 'San Francisco', 'Miami'],
    bidders: ['@ana', '@jt_rips', '@mike', '@dee', '@sam'],
    ticker: [
      { name: 'Dallas spot', price: '$86', who: '@jt_rips' }, { name: '2024 Halo Devon Kim', price: '$238', who: '@ana' }, { name: 'Green Bay spot', price: '$54', who: '@mike' },
      { name: 'Kansas City spot', price: '$31', who: '@dee' }, { name: '2025 Summit Jordan Pierce', price: '$640', who: '@sam' }, { name: 'Buffalo spot', price: '$72', who: '@ana' },
    ] as { name: string; price: string; who: string }[],
    shows: [
      { when: 'LIVE NOW', kind: 'Team break', title: '2025 Prizm Hobby, team break #3', host: 'Neptune Breaks', startsInSec: -1 },
      { when: 'TONIGHT · 8 PM', kind: 'Team break', title: '2025 Topps Chrome, 12-box case', host: 'Neptune Breaks', startsInSec: 8073 },
      { when: 'TOMORROW · 6:30 PM', kind: 'Singles auction', title: 'Graded rookies, PSA 10 night', host: 'Neptune Breaks', startsInSec: 89073 },
      { when: 'FRI · 7 PM', kind: 'Team break', title: 'Select Football Hobby, 6 boxes', host: 'Coastline Cards', startsInSec: 177273 },
      { when: 'SAT · 5 PM', kind: 'Sealed', title: 'Booster boxes at buy-it-now prices', host: 'Harbor Hobby', startsInSec: 256473 },
      { when: 'SUN · 11 AM', kind: 'Free giveaway', title: 'Sunday giveaway stream', host: 'Neptune Breaks', startsInSec: 321273 },
    ] as { when: string; kind: string; title: string; host: string; startsInSec: number }[],
    boardLabel: 'Live now · Prizm Hobby, team break #3',
    singles: [
      { sport: 'Basketball', img: 0, title: '2025 Aurora Andre Duval Gold /10', grade: 'PSA 10', price: '$1,250' },
      { sport: 'Basketball', img: 1, title: '2025 Summit Jordan Pierce /50 RC', grade: 'PSA 10', price: '$640' },
      { sport: 'Football', img: 2, title: '2023 Aurora Jalen Calloway RC', grade: 'PSA 10', price: '$412' },
      { sport: 'Baseball', img: 3, title: '2024 Summit Owen Tate Gold /10', grade: 'PSA 9', price: '$345' },
      { sport: 'Soccer', img: 4, title: '2025 Halo Nico Alvarez /25 RC', grade: 'PSA 10', price: '$320' },
      { sport: 'Baseball', img: 5, title: '2024 Aurora Ryan Hollis /75 RC', grade: 'PSA 10', price: '$275' },
      { sport: 'Basketball', img: 6, title: '2024 Halo Devon Kim Green RC', grade: 'PSA 9', price: '$238' },
      { sport: 'Football', img: 7, title: '2025 Eclipse Chase Donovan RC', grade: 'PSA 10', price: '$210' },
      { sport: 'Football', img: 8, title: '2024 Eclipse Quinn Harper', grade: 'BGS 9.5', price: '$186' },
      { sport: 'Soccer', img: 4, title: '2024 Halo Nico Alvarez Silver', grade: 'RAW', price: '$64' },
    ] as { sport: string; img: number; title: string; grade: string; price: string }[],
    singlesTotal: 24,
    lockCode: '7f3a9c21e84b06d5f2a17c93be4d0a68',
  },
  join: {
    eyebrow: 'Free to join',
    line1: 'Bid live.',
    line2: 'Win the card.',
    perks: ['Watch every show free', 'Reminders before the breaks you pick', 'Charged once per show, one box'],
    fine: 'By joining you agree to the terms and bidding rules.',
    ageNote: '18+ only for bidding and buying.',
  },
  seo: {
    siteUrl: 'https://neptunebreaks.com',
    titleTemplate: '%s | Neptune Breaks',
    defaultImage: '/img/site/og.jpg',
    twitter: '',
    pages: {
      home: { title: 'Neptune Breaks | Live card breaks, auctions and singles', description: 'Watch live sports card breaks, bid on named team spots in one tap, and shop graded singles. One charge and one box per show.', image: '' },
      shop: { title: 'Shop graded singles', description: 'Graded and raw sports card singles from the Neptune Breaks studio. Buy it now, ships fast, one box per order.', image: '' },
      rules: { title: 'Bidding rules and fair play', description: 'How bidding, late bids, charges, shipping and provably fair giveaways work on Neptune Breaks.', image: '' },
      sell: { title: 'Sell on Neptune Breaks', description: 'Stream your card breaks on Neptune Breaks: your own show page, labels from your dashboard and payouts after delivery.', image: '' },
      join: { title: 'Join Neptune Breaks', description: 'Sign in with an email code to bid live, follow shows and track your wins.', image: '', noindex: true },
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
