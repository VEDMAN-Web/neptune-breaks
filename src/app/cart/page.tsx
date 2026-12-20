import { redirect } from 'next/navigation';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { Blobs } from '@/components/Blobs';
import { CartClient } from '@/components/shop/CartClient';
import { currentUser, readiness } from '@/lib/auth';
import { cartView } from '@/server/shop';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Cart' };

export default async function Cart() {
  const u = await currentUser();
  if (!u) redirect('/join?next=/cart');
  const view = await cartView(u);
  const r = readiness(u);
  return (
    <div className="relative min-h-screen overflow-hidden">
      <Blobs />
      <div className="relative mx-auto flex max-w-[1180px] flex-col gap-6 px-4 pt-4 sm:px-8">
        <SiteHeader />
        <h1 className="text-4xl font-bold tracking-tight">Cart <span className="text-lg font-semibold text-slate">{view.count} card{view.count === 1 ? '' : 's'}</span></h1>
        <CartClient groups={view.groups} totalCents={view.totalCents} card={u.card ? `${u.card.brand} ending ${u.card.last4}` : null} ready={{ profileDone: r.profileDone, hasCard: r.hasCard }} />
        <SiteFooter />
      </div>
    </div>
  );
}
