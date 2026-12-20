import Link from 'next/link';
import { currentUser } from '@/lib/auth';
import { Logo } from './Logo';

export async function SiteHeader() {
  const u = await currentUser();
  return (
    <header className="glass mx-auto flex max-w-[1280px] flex-wrap items-center gap-x-5 gap-y-2 rounded-[20px] px-4 py-2.5">
      <Logo />
      <span className="flex-1 sm:hidden" />
      <nav aria-label="Main" className="rail order-last -mx-1 flex w-full gap-0.5 overflow-x-auto text-[15px] font-semibold whitespace-nowrap text-slate sm:order-none sm:mx-0 sm:w-auto sm:flex-1">
        <Link href="/#next" className="flex items-center gap-2 rounded-xl px-3 py-2 hover:text-ink"><span className="h-2 w-2 rounded-full bg-live" />Live</Link>
        <Link href="/wins" className="rounded-xl px-3 py-2 hover:text-ink">Your wins</Link>
        <Link href="/sell" className="rounded-xl px-3 py-2 hover:text-ink">Sell</Link>
        <Link href="/rules" className="rounded-xl px-3 py-2 hover:text-ink">Rules</Link>
      </nav>
      {u ? (
        <Link href="/account" className="flex items-center gap-2.5 rounded-full bg-white/70 py-1 pl-1 pr-3 text-sm font-semibold">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-[#C2410C] to-[#9C2820] font-bold text-white">{(u.username ?? u.email)[0].toUpperCase()}</span>
          {u.username ?? 'Finish account'}
        </Link>
      ) : (
        <div className="flex items-center gap-2">
          <Link href="/join?mode=signin" className="btn hidden px-3.5 text-[15px] sm:inline-flex">Sign in</Link>
          <Link href="/join" className="btn violet text-[15px]">Join free</Link>
        </div>
      )}
    </header>
  );
}
