import Link from 'next/link';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { Blobs } from '@/components/Blobs';
import { ApplyForm } from '@/components/sell/ApplyForm';
import { currentUser } from '@/lib/auth';
import { cols } from '@/lib/db';
import { stripeEnabled } from '@/server/payments';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Sell on Neptune' };

export default async function Sell() {
  const u = await currentUser();
  const app = u ? await (await cols()).applications.findOne({ userId: u._id }, { sort: { createdAt: -1 } }) : null;
  const submitted = app && app.agreedAt.getTime() > 0;
  return (
    <div className="relative min-h-screen overflow-x-clip">
      <Blobs />
      <div className="relative mx-auto flex max-w-[960px] flex-col gap-6 px-4 pt-4 sm:px-8">
        <SiteHeader />
        <section className="edge relative overflow-hidden rounded-[28px] border border-gold/40 text-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/site/studio-2.webp" alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#060A18]/95 via-[#0B1232]/75 to-transparent" />
          <div className="relative flex flex-col gap-3 p-8 sm:p-12">
            <h1 className="max-w-lg text-[clamp(36px,5vw,56px)] font-bold leading-none">Run your breaks <span className="goldtext">on Neptune.</span></h1>
            <p className="max-w-md text-lg text-white/85">Go live, sell spots and singles, ship one box per buyer, get paid after delivery.</p>
          </div>
        </section>
        <div className="grid gap-3 sm:grid-cols-3">
          {[['/img/site/box-aurora.webp', 'Plan a show in minutes'], ['/img/site/studio.webp', 'Host console built for breaks'], ['/img/cards/2023-aurora-jalen-calloway-psa-10-slab.webp', 'List graded singles']].map(([img, t]) => (
            <div key={t} className="glass overflow-hidden rounded-[22px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img} alt="" className="h-36 w-full bg-gradient-to-br from-violet-soft to-card object-contain p-2" loading="lazy" />
              <p className="p-4 font-semibold">{t}</p>
            </div>
          ))}
        </div>
        {!u ? (
          <div className="glass flex flex-wrap items-center justify-between gap-3 rounded-[24px] p-6"><p className="font-semibold">Join free first, then apply in 3 short steps.</p><Link href="/join?next=/sell" className="btn gold px-6 font-bold">Join to apply</Link></div>
        ) : u.sellerId ? (
          <div className="glass flex flex-wrap items-center justify-between gap-3 rounded-[24px] p-6"><p className="font-semibold">You’re a seller.</p><Link href="/studio" className="btn btn-dark px-6">Open seller studio</Link></div>
        ) : app?.status === 'pending' && submitted ? (
          <div className="glass rounded-[24px] p-6"><p className="text-lg font-bold">Application sent ✓</p><p className="text-slate">We review new sellers within 2 business days and email you either way.</p></div>
        ) : (
          <>
            {app?.status === 'rejected' && <p className="rounded-xl bg-lose-soft p-4 text-sm">Your last application was not approved{app.note ? `: ${app.note}` : '.'} You can apply again.</p>}
            <ApplyForm stripeOn={stripeEnabled()} payoutsReady={!!app?.payoutsReady}
              initial={{ businessName: app?.businessName ?? '', city: app?.city ?? '', bio: app?.bio ?? '', links: app?.links ?? '', experience: app?.experience ?? '' }} />
          </>
        )}
        <SiteFooter />
      </div>
    </div>
  );
}
