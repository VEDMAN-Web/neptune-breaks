import Link from 'next/link';
import { Logo } from './Logo';

export function SiteFooter() {
  return (
    <footer className="mt-6 flex flex-wrap items-start justify-between gap-x-8 gap-y-5 border-t border-ink/10 py-8 pb-10 text-sm">
      <div className="flex max-w-[340px] flex-col gap-3">
        <Logo />
        <span className="text-slate">18+ only for bidding and buying. No paid-chance spins or mystery prizes. Every break sells named spots shown before you buy.</span>
      </div>
      <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 font-medium text-slate">
        <Link href="/rules" className="hover:text-ink">Bidding rules</Link><Link href="/rules#charges" className="hover:text-ink">When am I charged?</Link><Link href="/rules#fair" className="hover:text-ink">Fair giveaways</Link><Link href="/sell" className="hover:text-ink">Sell on Neptune</Link><Link href="/rules#legal" className="hover:text-ink">Terms &amp; privacy</Link>
      </nav>
    </footer>
  );
}
