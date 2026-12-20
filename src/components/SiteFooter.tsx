import Link from 'next/link';

export function SiteFooter() {
  return (
    <footer className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-ink/10 py-6 pb-9 text-sm">
      <span className="text-slate">© Neptune Breaks · 18+ to bid or buy</span>
      <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2 font-semibold text-slate">
        <Link href="/rules">Bidding rules</Link><Link href="/rules#charges">When am I charged?</Link><Link href="/rules#fair">Fair giveaways</Link><Link href="/rules#legal">Terms &amp; privacy</Link>
      </nav>
    </footer>
  );
}
