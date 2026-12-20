import Link from 'next/link';
import { ThemeToggle } from '@/components/ThemeToggle';
import { redirect } from 'next/navigation';
import { Logo } from '@/components/Logo';
import { Blobs } from '@/components/Blobs';
import { currentUser } from '@/lib/auth';
import { cols } from '@/lib/db';
import { sellerOf } from '@/server/seller';

export const dynamic = 'force-dynamic';
export const metadata = { title: { default: 'Seller studio', template: '%s · Seller studio' }, robots: { index: false } };

export default async function StudioLayout({ children }: { children: React.ReactNode }) {
  const u = await currentUser();
  if (!u) redirect('/join?mode=signin&next=/studio');
  const seller = await sellerOf(u);
  if (!seller) redirect('/sell');
  const c = await cols();
  const [toShip, openCases] = await Promise.all([
    c.orders.countDocuments({ sellerId: seller._id, status: 'paid', fulfilment: { $in: ['unfulfilled', 'packed'] }, shipsWith: null }),
    c.cases.countDocuments({ sellerId: seller._id, status: 'open' }),
  ]);
  const nav: Array<[string, string, number]> = [['/studio', 'Overview', 0], ['/studio/shows', 'Shows', 0], ['/studio/listings', 'Cards for sale', 0], ['/studio/orders', 'Orders to ship', toShip], ['/studio/cases', 'Problems', openCases], ['/studio/payouts', 'Payouts', 0], ['/studio/settings', 'Shop profile', 0]];
  return (
    <div className="relative min-h-screen overflow-x-clip">
      <Blobs />
      <div className="relative mx-auto flex max-w-[1320px] flex-col gap-5 px-4 py-4 sm:px-6">
        <header className="glass flex flex-wrap items-center gap-3 rounded-[20px] px-4 py-2.5">
          <Logo />
          <span className="rounded-full bg-ink px-3 py-1 text-xs font-bold tracking-wide text-paper">SELLER STUDIO</span>
          <span className="flex-1 truncate font-semibold">{seller.name}</span>
          <ThemeToggle />
          <Link href={`/seller/${seller.slug}`} className="btn btn-ghost h-10 text-sm">View my shop</Link>
        </header>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
          <nav aria-label="Studio" className="glass rail flex shrink-0 gap-1 overflow-x-auto rounded-[22px] p-2 lg:w-60 lg:flex-col">
            {nav.map(([href, label, n]) => (
              <Link key={href} href={href} className="flex shrink-0 items-center justify-between gap-2 whitespace-nowrap rounded-[14px] px-3.5 py-2.5 text-[15px] font-semibold hover:bg-card/70">
                {label}{n > 0 && <span className="num grid h-6 min-w-6 place-items-center rounded-full bg-live px-1.5 text-xs text-white">{n}</span>}
              </Link>
            ))}
          </nav>
          <main className="min-w-0 flex-1">{children}</main>
        </div>
      </div>
    </div>
  );
}
