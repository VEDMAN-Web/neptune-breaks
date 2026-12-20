import Link from 'next/link';
import { currentUser } from '@/lib/auth';
import { cols } from '@/lib/db';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';

export async function SiteHeader() {
  const u = await currentUser();
  const unread = u ? await (await cols()).notices.countDocuments({ userId: u._id, readAt: null }) : 0;
  const inCart = u?.cart?.length ?? 0;
  const icon = 'glass relative grid h-11 w-11 place-items-center rounded-[13px] text-ink hover:-translate-y-0.5';
  const badge = 'num absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full px-1 text-[11px] font-bold';
  const nav = 'navl rounded-xl px-3 py-2';
  return (
    <div className="@container sticky top-3 z-40 mx-auto w-full max-w-[1280px]">
    <header className="glass edge flex w-full flex-wrap items-center gap-x-2 gap-y-2 rounded-[20px] px-3 py-2.5 @md:px-4 @2xl:gap-x-4">
      <Logo compact />
      <span className="flex-1 @5xl:hidden" />
      <nav aria-label="Main" className="rail order-last -mx-1 flex w-full gap-0.5 overflow-x-auto whitespace-nowrap text-[15px] font-medium text-slate @5xl:order-none @5xl:mx-0 @5xl:w-auto">
        <Link href="/#next" className={`${nav} flex items-center gap-2`}><span className="pulse-dot h-2 w-2 rounded-full bg-live" />Live</Link>
        <Link href="/shop" className={nav}>Shop singles</Link>
        <Link href="/wins" className={nav}>Your wins</Link>
        {u?.sellerId ? <Link href="/studio" className={nav}>Studio</Link> : <Link href="/sell" className={nav}>Sell</Link>}
        {u?.role === 'admin' && <Link href="/admin" className={nav}>Admin</Link>}
        <Link href="/rules" className={nav}>Rules</Link>
      </nav>
      <form action="/shop" role="search" className="glass ml-auto hidden h-11 min-w-0 flex-1 items-center gap-2 rounded-[13px] px-3.5 @7xl:flex @7xl:max-w-[260px]">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0 text-slate" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
        <label htmlFor="hdr-q" className="sr-only">Search cards</label>
        <input id="hdr-q" name="q" type="search" placeholder="Player, set, team, year…" className="w-full min-w-0 bg-transparent text-sm text-ink outline-none placeholder:text-slate" />
      </form>
      <div className="flex items-center gap-2">
        <ThemeToggle />
        {u ? (
          <>
            <Link href="/notifications" className={icon} aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}>
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21h4" /></svg>
              {unread > 0 && <span className={`${badge} bg-live text-white`}>{unread > 9 ? '9+' : unread}</span>}
            </Link>
            <Link href="/cart" className={icon} aria-label={`Cart${inCart ? `, ${inCart} cards` : ''}`}>
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 4h2l2.4 11h11L21 7H6.2" /><circle cx="9" cy="20" r="1.4" /><circle cx="17" cy="20" r="1.4" /></svg>
              {inCart > 0 && <span className={`${badge} gold`}>{inCart}</span>}
            </Link>
            <Link href="/account" className="glass flex items-center gap-2.5 rounded-full py-1 pl-1 pr-1 text-sm font-semibold @3xl:pr-3">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-teal to-[#1A3F90] font-bold text-white">{(u.username ?? u.email)[0].toUpperCase()}</span>
              <span className="hidden @3xl:inline">{u.username ?? 'Finish account'}</span>
            </Link>
          </>
        ) : (
          <>
            <Link href="/join?mode=signin" className="btn hidden px-3 text-[15px] @md:inline-flex">Sign in</Link>
            <Link href="/join" className="btn gold whitespace-nowrap px-3.5 text-[15px] font-bold">Join free</Link>
          </>
        )}
      </div>
    </header>
    </div>
  );
}
