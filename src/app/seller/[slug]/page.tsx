import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { Blobs } from '@/components/Blobs';
import { ListingTile } from '@/components/shop/ListingTile';
import { FollowButton } from '@/components/shop/FollowButton';
import { currentUser } from '@/lib/auth';
import { cols } from '@/lib/db';
import { showWhen } from '@/lib/time';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const s = await (await cols()).sellers.findOne({ slug: (await params).slug });
  return s ? { title: s.name, description: s.bio ?? `${s.name} on Neptune Breaks` } : {};
}

export default async function SellerPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = await cols();
  const s = await c.sellers.findOne({ slug });
  if (!s) notFound();
  const [u, shows, listings, followers, sold] = await Promise.all([
    currentUser(),
    c.shows.find({ sellerId: s._id, status: { $ne: 'ended' } }).sort({ status: 1, startsAt: 1 }).limit(8).toArray(),
    c.listings.find({ sellerId: s._id, status: 'active' }).sort({ createdAt: -1 }).limit(40).toArray(),
    c.users.countDocuments({ following: s._id }),
    c.orders.countDocuments({ sellerId: s._id, status: 'paid' }),
  ]);
  const initials = s.name.split(' ').map((w) => w[0]).join('').slice(0, 2);
  return (
    <div className="relative min-h-screen overflow-hidden">
      <Blobs />
      <div className="relative mx-auto flex max-w-[1240px] flex-col gap-8 px-4 pt-4 sm:px-8">
        <SiteHeader />
        <section className="overflow-hidden rounded-[34px] bg-white shadow-[0_40px_90px_-56px_rgba(76,60,170,.6)]">
          <div className="relative h-44 sm:h-56">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.banner ?? '/img/site/crowd.webp'} alt="" className="h-full w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/40 to-transparent" />
          </div>
          <div className="flex flex-wrap items-end gap-x-6 gap-y-4 px-6 pb-6 sm:px-9">
            <span className="violet -mt-14 grid h-28 w-28 shrink-0 place-items-center rounded-[30px] border-[5px] border-white text-4xl font-bold">{initials}</span>
            <div className="min-w-0 flex-[1_1_260px] pt-3">
              <h1 className="text-[34px] font-bold tracking-tight">{s.name}{s.verified && <span className="ml-2 align-middle text-base text-violet" aria-label="Verified seller">✔</span>}</h1>
              <p className="text-slate">{s.bio} · Ships from {s.city} · {sold} orders</p>
            </div>
            <FollowButton sellerId={String(s._id)} on={!!u?.following?.some((f) => f.equals(s._id))} followers={followers} returnTo={`/seller/${s.slug}`} />
          </div>
        </section>

        {shows.length > 0 && (
          <section className="flex flex-col gap-4">
            <h2 className="text-2xl font-bold tracking-tight">Shows</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {shows.map((sh) => (
                <Link key={String(sh._id)} href={sh.status === 'live' ? `/live/${sh.slug}` : `/show/${sh.slug}`} className="lift overflow-hidden rounded-[22px] bg-white shadow-[0_24px_50px_-34px_rgba(76,60,170,.5)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {sh.cover ? <img src={sh.cover} alt="" loading="lazy" className="aspect-video w-full object-cover" /> : <div className="aspect-video" style={{ background: sh.art }} />}
                  <div className="p-3.5"><span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${sh.status === 'live' ? 'bg-live text-white' : 'bg-ink/5'}`}>{showWhen(sh.startsAt, sh.status)}</span><div className="mt-1.5 truncate font-semibold">{sh.title}</div></div>
                </Link>
              ))}
            </div>
          </section>
        )}
        <section className="flex flex-col gap-4">
          <h2 className="text-2xl font-bold tracking-tight">Shop · {listings.length}</h2>
          {listings.length === 0 ? <p className="text-slate">No cards listed right now.</p> : <div className="grid grid-cols-2 gap-5 sm:grid-cols-[repeat(auto-fill,minmax(180px,1fr))]">{listings.map((l) => <ListingTile key={String(l._id)} l={l} />)}</div>}
        </section>
        <SiteFooter />
      </div>
    </div>
  );
}
