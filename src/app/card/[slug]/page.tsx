import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { Blobs } from '@/components/Blobs';
import { Gallery } from '@/components/shop/Gallery';
import { CardActions } from '@/components/shop/CardActions';
import { ListingTile } from '@/components/shop/ListingTile';
import { currentUser } from '@/lib/auth';
import { cols } from '@/lib/db';
import { usd } from '@/lib/money';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const l = await (await cols()).listings.findOne({ slug: (await params).slug });
  return l ? { title: `${l.title}, ${l.grade}`, description: `${l.title} (${l.grade}) for ${usd(l.priceCents)} on Neptune Breaks.` } : {};
}

export default async function CardPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = await cols();
  const l = await c.listings.findOne({ slug });
  if (!l || l.status === 'draft') notFound();
  const [u, seller, more] = await Promise.all([
    currentUser(),
    c.sellers.findOne({ _id: l.sellerId }),
    c.listings.find({ sellerId: l.sellerId, status: 'active', _id: { $ne: l._id } }).sort({ createdAt: -1 }).limit(5).toArray(),
  ]);
  const facts: Array<[string, string]> = [['Player', l.player], ['Set', `${l.year} ${l.set}`], ['Sport', l.sport], ['Grade', l.grade]];
  return (
    <div className="relative min-h-screen overflow-hidden">
      <Blobs />
      <div className="relative mx-auto flex max-w-[1180px] flex-col gap-8 px-4 pt-4 sm:px-8">
        <SiteHeader />
        <nav aria-label="Breadcrumb" className="text-sm text-slate"><Link href="/shop" className="font-semibold text-violet">Shop</Link> / {l.sport}</nav>
        <div className="flex flex-wrap gap-10">
          <div className="flex flex-[1_1_320px] justify-center">
            <Gallery photos={l.photos ?? []} alt={l.title} art={l.art} />
          </div>
          <div className="flex min-w-0 flex-[1_1_360px] flex-col gap-5">
            <div>
              <h1 className="text-[clamp(28px,3.4vw,40px)] font-bold leading-tight tracking-tight">{l.title}</h1>
              <div className="mt-2 flex flex-wrap gap-2 text-sm font-semibold"><span className="rounded-full bg-[#EEEAFF] px-3 py-1 text-violet-ink">{l.grade}</span><span className="rounded-full bg-white/70 px-3 py-1">{l.year} {l.set}</span></div>
            </div>
            <div className="num text-5xl font-bold">{usd(l.priceCents)}</div>
            <CardActions listingId={String(l._id)} available={l.status === 'active'} returnTo={`/card/${l.slug}`}
              inCart={!!u?.cart?.some((x) => x.listingId.equals(l._id))} watching={!!u?.watch?.some((w) => w.equals(l._id))} own={!!u?.sellerId?.equals(l.sellerId)} />
            {seller && (
              <Link href={`/seller/${seller.slug}`} className="glass lift flex items-center gap-3 rounded-[20px] p-4">
                <span className="violet grid h-11 w-11 place-items-center rounded-full text-sm font-bold">{seller.name.split(' ').map((w) => w[0]).join('').slice(0, 2)}</span>
                <span className="flex-1"><b>{seller.name}</b><br /><span className="text-sm text-slate">Ships from {seller.city} · same-seller show wins ship free together</span></span>
                <span className="font-semibold text-violet">Shop →</span>
              </Link>
            )}
            <dl className="glass grid grid-cols-2 gap-x-4 gap-y-3 rounded-[20px] p-5 text-sm">
              {facts.map(([k, v]) => <div key={k}><dt className="text-slate">{k}</dt><dd className="font-semibold">{v}</dd></div>)}
            </dl>
            {l.description && <p className="text-[15px] text-slate">{l.description}</p>}
            <p className="text-xs text-slate">14-day returns if the card doesn’t match its photos. One flat shipping fee per seller.</p>
          </div>
        </div>
        {more.length > 0 && (
          <section className="flex flex-col gap-4">
            <h2 className="text-2xl font-bold tracking-tight">More from {seller?.name}</h2>
            <div className="grid grid-cols-2 gap-5 sm:grid-cols-[repeat(auto-fill,minmax(180px,1fr))]">{more.map((m) => <ListingTile key={String(m._id)} l={m} />)}</div>
          </section>
        )}
        <SiteFooter />
      </div>
    </div>
  );
}
