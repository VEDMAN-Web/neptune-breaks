import Link from 'next/link';
import { redirect } from 'next/navigation';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { Blobs } from '@/components/Blobs';
import { CardSection } from '@/components/account/CardSection';
import { SignOut } from '@/components/account/Actions';
import { ListingTile } from '@/components/shop/ListingTile';
import { currentUser } from '@/lib/auth';
import { cols } from '@/lib/db';
import { fullWhen } from '@/lib/time';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Your account' };

export default async function Account() {
  const u = await currentUser();
  if (!u) redirect('/join?mode=signin&next=/account');
  if (!u.username) redirect('/join?next=/account');
  const c = await cols();
  const [reminded, hosting, watched] = await Promise.all([
    c.shows.find({ _id: { $in: u.reminders }, status: { $ne: 'ended' } }).sort({ startsAt: 1 }).toArray(),
    u.sellerId ? c.shows.find({ sellerId: u.sellerId, status: { $ne: 'ended' } }).sort({ startsAt: 1 }).toArray() : Promise.resolve([]),
    c.listings.find({ _id: { $in: u.watch ?? [] } }).toArray(),
  ]);
  return (
    <div className="relative min-h-screen overflow-hidden">
      <Blobs />
      <div className="relative mx-auto flex max-w-[960px] flex-col gap-5 px-4 pt-4 sm:px-8">
        <SiteHeader />
        <h1 className="text-4xl font-bold tracking-tight">Hi, {u.username}</h1>
        <div className="glass flex flex-wrap items-center justify-between gap-3 rounded-[22px] p-5">
          <span><b>Signed in as</b><br /><span className="text-slate">{u.email}</span></span>
          <SignOut />
        </div>
        <CardSection card={u.card ? `${u.card.brand} ending ${u.card.last4}${u.card.fake ? ' (test card)' : ''}` : null} />
        {u.spendLimitCents !== null && <p className="text-sm text-slate">New accounts can have up to ${u.spendLimitCents / 100} in wins and live bids until a first order arrives.</p>}

        {hosting.length > 0 && (
          <section className="glass rounded-[22px] p-5">
            <div className="mb-2 flex items-center justify-between"><h2 className="text-xl font-bold">Your shows (host)</h2><Link href="/studio" className="btn btn-dark h-10 text-sm">Seller studio</Link></div>
            <ul className="divide-y divide-ink/5">{hosting.map((s) => (
              <li key={String(s._id)} className="flex flex-wrap items-center justify-between gap-2 py-2.5"><span><b className="font-semibold">{s.title}</b><br /><span className="text-sm text-slate">{s.status === 'live' ? 'Live now' : fullWhen(s.startsAt)}</span></span>
                <Link href={`/host/${s.slug}`} className="btn btn-dark h-10 text-sm">Open host console</Link></li>
            ))}</ul>
          </section>
        )}

        <section className="glass rounded-[22px] p-5">
          <h2 className="mb-3 text-xl font-bold">Watchlist</h2>
          {watched.length === 0 ? <p className="text-slate">Tap “Watch this card” on any card to save it here. <Link className="font-semibold text-violet" href="/shop">Shop →</Link></p>
            : <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">{watched.map((l) => <ListingTile key={String(l._id)} l={l} />)}</div>}
        </section>

        <section className="glass rounded-[22px] p-5">
          <h2 className="mb-2 text-xl font-bold">Reminders</h2>
          {reminded.length === 0 ? <p className="text-slate">None yet. <Link className="font-semibold text-violet" href="/#next">Find a show →</Link></p> : (
            <ul className="divide-y divide-ink/5">{reminded.map((s) => (
              <li key={String(s._id)} className="flex items-center gap-3 py-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {s.cover && <img src={s.cover} alt="" className="h-12 w-20 rounded-lg object-cover" loading="lazy" />}
                <span><Link href={`/show/${s.slug}`} className="font-semibold">{s.title}</Link><br /><span className="text-sm text-slate">{fullWhen(s.startsAt)}</span></span></li>
            ))}</ul>
          )}
        </section>
        <SiteFooter />
      </div>
    </div>
  );
}
