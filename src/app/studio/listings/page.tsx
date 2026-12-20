import Link from 'next/link';
import { cols } from '@/lib/db';
import { usd } from '@/lib/money';
import { requireSeller } from '@/server/studio';

export const metadata = { title: 'Cards for sale' };

export default async function StudioListings({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const seller = await requireSeller();
  const tab = (await searchParams).tab === 'sold' ? 'sold' : (await searchParams).tab === 'draft' ? 'draft' : 'active';
  const c = await cols();
  const [list, counts] = await Promise.all([
    c.listings.find({ sellerId: seller._id, status: tab }).sort({ createdAt: -1 }).limit(200).toArray(),
    c.listings.aggregate<{ _id: string; n: number }>([{ $match: { sellerId: seller._id } }, { $group: { _id: '$status', n: { $sum: 1 } } }]).toArray(),
  ]);
  const n = (k: string) => counts.find((x) => x._id === k)?.n ?? 0;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl font-bold tracking-tight">Cards for sale</h1><Link href="/studio/listings/new" className="btn gold h-11 px-5 font-bold">+ List a card</Link></div>
      <nav className="flex gap-2">{(['active', 'draft', 'sold'] as const).map((k) => (
        <Link key={k} href={`/studio/listings?tab=${k}`} className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === k ? 'bg-ink text-white' : 'bg-white/70'}`}>{{ active: 'On sale', draft: 'Drafts', sold: 'Sold' }[k]} · {n(k)}</Link>
      ))}</nav>
      {list.length === 0 ? <p className="glass rounded-[22px] p-6 text-slate">Nothing here yet.</p> : (
        <ul className="glass divide-y divide-ink/5 rounded-[22px] px-4">
          {list.map((l) => (
            <li key={String(l._id)} className="flex items-center gap-4 py-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {l.photos?.[0] ? <img src={l.photos[0]} alt="" className="h-20 w-14 shrink-0 object-contain" loading="lazy" /> : <span className="h-20 w-14 shrink-0 rounded-lg" style={{ background: l.art }} />}
              <span className="min-w-0 flex-1"><b className="block truncate">{l.title}</b><span className="text-sm text-slate">{l.grade} · {l.photos?.length ?? 0} photos</span></span>
              <span className="num font-bold">{usd(l.priceCents)}</span>
              {l.status !== 'sold' ? <Link href={`/studio/listings/${String(l._id)}`} className="btn btn-ghost h-10 px-4 text-sm">Edit</Link> : <Link href={`/card/${l.slug}`} className="btn btn-ghost h-10 px-4 text-sm">View</Link>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
