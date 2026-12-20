import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { Blobs } from '@/components/Blobs';

import { RemindButton } from '@/components/RemindButton';
import { Countdown, CopyLink, StarTeams } from '@/components/show/ShowExtras';
import { currentUser } from '@/lib/auth';
import { cols } from '@/lib/db';
import { showBySlug } from '@/lib/queries';
import { fullWhen } from '@/lib/time';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const r = await showBySlug((await params).slug);
  return r ? { title: r.show.title, description: `${r.show.title} · ${fullWhen(r.show.startsAt)} · live on Neptune Breaks` } : {};
}

/** The page sellers share: countdown, reminder, and the teams up for grabs. */
export default async function ShowPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const r = await showBySlug(slug);
  if (!r) notFound();
  const { show, seller } = r;
  if (show.status === 'live') redirect(`/live/${show.slug}`);
  const [user, c] = await Promise.all([currentUser(), cols()]);
  const taken = (await c.items.find({ showId: show._id, status: 'sold', spotKey: { $ne: null } }).project<{ spotKey: string }>({ spotKey: 1 }).toArray()).map((i) => i.spotKey);
  const id = String(show._id);
  const path = `/show/${show.slug}`;

  return (
    <div className="relative min-h-screen overflow-hidden">
      <Blobs a="#FFD9C4" b="#DCD3FF" />
      <div className="relative mx-auto flex max-w-[1240px] flex-col gap-10 px-4 pt-4 sm:px-8">
        <SiteHeader />
        <section className="flex flex-wrap items-center gap-6 rounded-[34px] border border-white/90 p-7 shadow-[0_40px_90px_-50px_rgba(176,90,40,.5)] sm:p-12"
          style={{ background: 'linear-gradient(130deg,#FFF1E8 0%,#FFE0CF 40%,#F3DDFF 100%)' }}>
          <div className="rise flex min-w-0 flex-[1_1_440px] flex-col items-start gap-4">
            {seller && <span className="glass rounded-full px-3.5 py-1.5 text-sm font-semibold">{seller.name}{seller.verified ? ' · verified' : ''}</span>}
            <h1 className="text-[clamp(38px,5vw,62px)] font-bold leading-none tracking-[-0.04em]">{show.title}</h1>
            <div className="flex flex-wrap gap-2 text-sm font-semibold">
              <span className="glass rounded-full px-3 py-1.5">{fullWhen(show.startsAt)}</span>
              <span className="glass rounded-full px-3 py-1.5">{show.format === 'team' ? 'Pick your team' : 'Singles + giveaways'}</span>
              <span className="glass num rounded-full px-3 py-1.5">{show.remindedCount} reminded</span>
            </div>
            {show.status === 'scheduled' ? <Countdown to={show.startsAt.toISOString()} /> : <p className="text-lg font-semibold">This show has ended.</p>}
            <div className="flex flex-wrap gap-2.5">
              {show.status === 'scheduled' && <RemindButton big showId={id} on={!!user?.reminders.some((x) => x.equals(show._id))} count={show.remindedCount} returnTo={path} />}
              <CopyLink path={path} />
            </div>
          </div>
          <div aria-hidden className="relative min-w-0 flex-[1_1_380px]">
            {show.cover
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={show.cover} alt="" className="w-full rounded-[26px] shadow-[0_30px_60px_-30px_rgba(120,60,30,.55)]" />
              : null}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/img/site/box-${['aurora', 'nova', 'halo', 'summit'][show.slug.length % 4]}.webp`} alt="" className="float absolute -bottom-10 -right-4 hidden w-40 sm:block" />
          </div>
        </section>

        {show.spots.length > 0 && <StarTeams showId={id} spots={show.spots} initial={user?.stars[id] ?? []} taken={taken} returnTo={path} />}

        <section className="grid gap-4 sm:grid-cols-3">
          <div className="glass rounded-3xl p-5"><h3 className="font-bold">What’s in the box</h3><p className="mt-1 text-sm text-slate">{show.boxNote}</p></div>
          <div className="glass rounded-3xl p-5"><h3 className="font-bold">How you pay</h3><p className="mt-1 text-sm text-slate">One charge when the show ends. All your wins ship in one box.</p></div>
          <Link href="/rules#fair" className="glass lift rounded-3xl p-5"><h3 className="font-bold">Free giveaways</h3><p className="mt-1 text-sm text-slate">Free to enter. Anyone can check the draw. <span className="font-semibold text-violet">How →</span></p></Link>
        </section>
        <SiteFooter />
      </div>
    </div>
  );
}
