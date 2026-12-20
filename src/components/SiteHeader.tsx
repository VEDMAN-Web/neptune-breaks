import Link from 'next/link';
import { currentUser } from '@/lib/auth';
import { cols } from '@/lib/db';
import { Logo } from './Logo';

export async function SiteHeader() {
  const u = await currentUser();
  const unread = u ? await (await cols()).notices.countDocuments({ userId: u._id, readAt: null }) : 0;
  const inCart = u?.cart?.length ?? 0;
  const icon = 'relative grid h-11 w-11 place-items-center rounded-[14px] bg-white/70';
  const badge = 'num absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full px-1 text-[11px] font-bold text-white';
  return (
    <header className="glass mx-auto flex w-full max-w-[1280px] flex-wrap items-center gap-x-2 gap-y-2 rounded-[20px] sm:gap-x-5 px-4 py-2.5">
      <Logo />
      <span className="flex-1 sm:hidden" />
      <nav aria-label="Main" className="rail order-last -mx-1 flex w-full gap-0.5 overflow-x-auto whitespace-nowrap text-[15px] font-semibold text-slate sm:order-none sm:mx-0 sm:w-auto sm:flex-1">
        <Link href="/#next" className="flex items-center gap-2 rounded-xl px-3 py-2 hover:text-ink"><span className="h-2 w-2 rounded-full bg-live" />Live</Link>
        <Link href="/shop" className="rounded-xl px-3 py-2 hover:text-ink">Shop</Link>
        <Link href="/wins" className="rounded-xl px-3 py-2 hover:text-ink">Your wins</Link>
        {u?.sellerId ? <Link href="/studio" className="rounded-xl px-3 py-2 hover:text-ink">Studio</Link> : <Link href="/sell" className="rounded-xl px-3 py-2 hover:text-ink">Sell</Link>}
        {u?.role === 'admin' && <Link href="/admin" className="rounded-xl px-3 py-2 hover:text-ink">Admin</Link>}
        <Link href="/rules" className="rounded-xl px-3 py-2 hover:text-ink">Rules</Link>
      </nav>
      {u ? (
        <div className="flex items-center gap-2">
          <Link href="/notifications" className={icon} aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}>
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#16173A" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21h4" /></svg>
            {unread > 0 && <span className={`${badge} bg-live`}>{unread > 9 ? '9+' : unread}</span>}
          </Link>
          <Link href="/cart" className={icon} aria-label={`Cart${inCart ? `, ${inCart} cards` : ''}`}>
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#16173A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 4h2l2.4 11h11L21 7H6.2" /><circle cx="9" cy="20" r="1.4" /><circle cx="17" cy="20" r="1.4" /></svg>
            {inCart > 0 && <span className={`${badge} bg-violet`}>{inCart}</span>}
          </Link>
          <Link href="/account" className="flex items-center gap-2.5 rounded-full bg-white/70 py-1 pl-1 pr-3 text-sm font-semibold">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-[#C2410C] to-[#9C2820] font-bold text-white">{(u.username ?? u.email)[0].toUpperCase()}</span>
            <span className="hidden sm:inline">{u.username ?? 'Finish account'}</span>
          </Link>
        </div>
      ) : (
        <div className="flex items-center gap-2">
          <Link href="/join?mode=signin" className="btn hidden px-3.5 text-[15px] sm:inline-flex">Sign in</Link>
          <Link href="/join" className="btn violet text-[15px]">Join free</Link>
        </div>
      )}
    </header>
  );
}
