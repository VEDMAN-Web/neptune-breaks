import Link from 'next/link';

/** Bottom tabs on phones, from the approved phone design. Hidden on larger screens (see v3-app.css). */
const TABS: { label: string; href: string; is: string[]; icon: React.ReactNode }[] = [
  { label: 'Home', href: '/', is: ['home'], icon: <path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z" /> },
  { label: 'Live', href: '/live', is: ['live'], icon: <><circle cx="12" cy="12" r="2" /><path d="M16.2 7.8a6 6 0 0 1 0 8.4M7.8 16.2a6 6 0 0 1 0-8.4M19 5a10 10 0 0 1 0 14M5 19A10 10 0 0 1 5 5" /></> },
  { label: 'Breaks', href: '/breaks', is: ['breaks', 'show'], icon: <><rect x="3" y="5" width="18" height="16" rx="2.5" /><path d="M3 10h18M8 3v4M16 3v4" /></> },
  { label: 'Shop', href: '/shop', is: ['shop', 'card'], icon: <><path d="M20.6 13.4L13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z" /><circle cx="7.5" cy="7.5" r="1.5" /></> },
  { label: 'Wins', href: '/wins', is: ['wins', 'order'], icon: <><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z" /><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" /></> },
];

export function TabBar({ page }: { page?: string }) {
  return (
    <nav aria-label="Tabs" className="tabBar">
      {TABS.map((t) => {
        const on = !!page && t.is.includes(page);
        return (
          <Link key={t.label} href={t.href} aria-current={on ? 'page' : undefined} className={on ? 'on' : undefined}>
            {t.label === 'Live' && <span className="dot tabDot" />}
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={on ? 2.4 : 2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{t.icon}</svg>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
