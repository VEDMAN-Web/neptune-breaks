import Link from 'next/link';
import { ThemeToggle } from '@/components/ThemeToggle';
import { Logo } from '@/components/Logo';
import { Blobs } from '@/components/Blobs';
import { cols } from '@/lib/db';
import { requireAdmin } from '@/server/studio';

export const dynamic = 'force-dynamic';
export const metadata = { title: { default: 'Admin', template: '%s · Admin' }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const c = await cols();
  const [apps, cases, reports] = await Promise.all([
    c.applications.countDocuments({ status: 'pending', agreedAt: { $gt: new Date(0) } }),
    c.cases.countDocuments({ status: { $in: ['open', 'seller_replied'] } }),
    c.chat.countDocuments({ 'reportedBy.0': { $exists: true }, reviewed: { $ne: true } }),
  ]);
  const nav: Array<[string, string, number]> = [['/admin', 'Overview', 0], ['/admin/applications', 'Seller applications', apps], ['/admin/cases', 'Problems', cases], ['/admin/moderation', 'Chat reports', reports], ['/admin/orders', 'Orders', 0], ['/admin/users', 'Users', 0], ['/admin/sellers', 'Sellers', 0], ['/admin/rules', 'Fees & rules', 0], ['/admin/money', 'Money & QuickBooks', 0]];
  return (
    <div className="relative min-h-screen overflow-x-clip">
      <Blobs />
      <div className="relative mx-auto flex max-w-[1320px] flex-col gap-5 px-4 py-4 sm:px-6">
        <header className="glass flex flex-wrap items-center gap-3 rounded-[20px] px-4 py-2.5">
          <Logo />
          <span className="rounded-full bg-lose px-3 py-1 text-xs font-bold tracking-wide text-white">ADMIN</span>
          <span className="flex-1" />
          <ThemeToggle />
          <Link href="/" className="btn btn-ghost h-10 text-sm">View site</Link>
        </header>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
          <nav aria-label="Admin" className="glass rail flex shrink-0 gap-1 overflow-x-auto rounded-[22px] p-2 lg:w-64 lg:flex-col">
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
