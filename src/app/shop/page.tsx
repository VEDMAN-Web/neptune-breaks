import Link from 'next/link';
import type { Filter } from 'mongodb';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { Blobs } from '@/components/Blobs';
import { ListingTile } from '@/components/shop/ListingTile';
import { cols, type Listing } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Shop graded cards' };

const SPORTS = ['Basketball', 'Football', 'Baseball', 'Soccer', 'Pokémon'] as const;
const PRICES: Array<[string, string, number]> = [['u50', 'Under $50', 5_000], ['u200', 'Under $200', 20_000], ['u1000', 'Under $1,000', 100_000]];
const SORTS: Array<[string, string]> = [['new', 'Newest'], ['low', 'Price: low to high'], ['high', 'Price: high to low']];

type SP = { q?: string; sport?: string; graded?: string; price?: string; sort?: string };

export default async function Shop({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = (sp.q ?? '').trim().slice(0, 60);
  const filter: Filter<Listing> = { status: 'active' };
  if (q) filter.$text = { $search: q };
  if (SPORTS.includes(sp.sport as (typeof SPORTS)[number])) filter.sport = sp.sport as Listing['sport'];
  if (sp.graded === '1') filter.grade = { $ne: 'Raw' };
  const price = PRICES.find((p) => p[0] === sp.price);
  if (price) filter.priceCents = { $lt: price[2] };
  const sort: Record<string, 1 | -1> = sp.sort === 'low' ? { priceCents: 1 } : sp.sort === 'high' ? { priceCents: -1 } : { createdAt: -1 };
  const c = await cols();
  const [items, total] = await Promise.all([c.listings.find(filter).sort(sort).limit(60).toArray(), c.listings.countDocuments(filter)]);

  const link = (patch: Partial<SP>) => {
    const next = { ...sp, ...patch };
    const qs = new URLSearchParams(Object.entries(next).filter(([, v]) => v) as Array<[string, string]>).toString();
    return `/shop${qs ? `?${qs}` : ''}`;
  };
  const chip = (on: boolean) => `shrink-0 whitespace-nowrap rounded-full border-[1.5px] px-3.5 py-2 text-sm font-semibold ${on ? 'border-ink bg-ink text-paper' : 'border-ink/10 bg-card'}`;

  return (
    <div className="relative min-h-screen overflow-x-clip">
      <Blobs />
      <div className="relative mx-auto flex max-w-[1280px] flex-col gap-6 px-4 pt-4 sm:px-8">
        <SiteHeader />
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1 className="text-4xl font-bold">Shop graded cards</h1>
          <form action="/shop" className="flex w-full max-w-md gap-2">
            {Object.entries(sp).filter(([k, v]) => k !== 'q' && v).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
            <label htmlFor="q" className="sr-only">Search cards</label>
            <input id="q" name="q" defaultValue={q} className="field flex-1" placeholder="Player, set or year" />
            <button className="btn btn-dark h-[50px]">Search</button>
          </form>
        </div>
        <nav aria-label="Filters" className="rail -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          <Link href={link({ sport: undefined })} className={chip(!sp.sport)}>All sports</Link>
          {SPORTS.map((s) => <Link key={s} href={link({ sport: sp.sport === s ? undefined : s })} className={chip(sp.sport === s)}>{s}</Link>)}
          <span className="mx-1 w-px shrink-0 bg-ink/10" />
          <Link href={link({ graded: sp.graded === '1' ? undefined : '1' })} className={chip(sp.graded === '1')}>Graded only</Link>
          {PRICES.map(([k, l]) => <Link key={k} href={link({ price: sp.price === k ? undefined : k })} className={chip(sp.price === k)}>{l}</Link>)}
        </nav>
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="text-slate">{total} card{total === 1 ? '' : 's'}{q ? ` for “${q}”` : ''}</span>
          <span className="flex gap-3 font-semibold">{SORTS.map(([k, l]) => <Link key={k} href={link({ sort: k === 'new' ? undefined : k })} className={(sp.sort ?? 'new') === k ? 'text-ink underline' : 'text-slate'}>{l}</Link>)}</span>
        </div>
        {items.length === 0
          ? <p className="glass rounded-3xl p-8 text-center text-slate">No cards match. <Link href="/shop" className="font-semibold text-violet">Clear filters</Link></p>
          : <div className="grid grid-cols-2 gap-5 sm:grid-cols-[repeat(auto-fill,minmax(190px,1fr))]">{items.map((l) => <ListingTile key={String(l._id)} l={l} />)}</div>}
        <SiteFooter />
      </div>
    </div>
  );
}
