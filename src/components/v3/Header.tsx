import Link from 'next/link';
import { currentUser } from '@/lib/auth';
import { cols } from '@/lib/db';
import { getContent } from '@/lib/content';
import { Logo } from './Logo';
import { Icon } from './Icon';

const iconBtn: React.CSSProperties = { position: 'relative', overflow: 'visible', width: 36, height: 36, borderRadius: 10, display: 'grid', placeItems: 'center', color: 'var(--ink)', background: 'var(--soft)', border: '1px solid var(--line)' };
const badge: React.CSSProperties = { position: 'absolute', top: -4, right: -4, minWidth: 16, height: 16, padding: '0 4px', borderRadius: 9, fontSize: 10, fontWeight: 700, display: 'grid', placeItems: 'center' };

/** Site header from the approved design. `active` is the nav label to underline. */
export async function Header({ active }: { active?: string }) {
  const [u, site] = await Promise.all([currentUser(), getContent('site')]);
  const unread = u ? await (await cols()).notices.countDocuments({ userId: u._id, readAt: null }) : 0;
  const inCart = u?.cart?.length ?? 0;
  const nav = site.nav.map((l) => (l.href === '/sell' && u?.sellerId ? { label: 'Studio', href: '/studio' } : l));
  if (u?.role === 'admin') nav.push({ label: 'Admin', href: '/admin' });
  const name = u?.username ?? u?.email.split('@')[0] ?? '';
  return (
    <header style={{ position: 'sticky', top: 0, zIndex: 40, borderBottom: '1px solid var(--line)', background: 'var(--header-bg)', backdropFilter: 'blur(20px) saturate(170%)', WebkitBackdropFilter: 'blur(20px) saturate(170%)' }}>
      <div className="hdrRow" style={{ maxWidth: 1200, margin: '0 auto', paddingLeft: 20, paddingRight: 20, height: 58, display: 'flex', alignItems: 'center', gap: 28 }}>
        <Logo name={site.name} />
        <nav aria-label="Main" className="hdrNav" style={{ display: 'flex', flex: 'none', gap: 22, fontSize: 13.5 }}>
          {nav.map((l, i) => (
            <Link key={l.label} href={l.href} className={`navl${active === l.label ? ' on' : ''}`} aria-current={active === l.label ? 'page' : undefined} style={i === 0 ? { display: 'flex', alignItems: 'center', gap: 6 } : undefined}>
              {i === 0 && <span className="dot ring" style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--live)' }} />}{l.label}
            </Link>
          ))}
        </nav>
        <div style={{ flex: 1, minWidth: 0, display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 8 }}>
          <Link href="/shop" className="btn hdrSearchBtn" aria-label="Search cards" style={{ ...iconBtn, display: 'none' }}><Icon name="search" /></Link>
          <form action="/shop" role="search" className="hdrSearch" style={{ minWidth: 36, display: 'flex', alignItems: 'center', gap: 8, padding: '0 10px 0 12px', height: 36, borderRadius: 10, background: 'var(--soft)', border: '1px solid var(--line)', flex: '0 1 240px', color: 'var(--muted)' }}>
            <Icon name="search" size={15} />
            <label htmlFor="nb-q" className="sr">{site.searchPlaceholder}</label>
            <input id="nb-q" name="q" type="search" placeholder="Search players, sets, teams" style={{ background: 'transparent', border: 0, color: 'var(--ink)', fontSize: 13, width: '100%', minWidth: 0, outline: 'none' }} />
            <kbd className="hdrKbd" style={{ font: "600 10.5px 'Inter Variable', Inter, sans-serif", padding: '2px 6px', borderRadius: 5, border: '1px solid var(--line)', color: 'var(--muted)' }}>/</kbd>
          </form>
          {u ? (
            <>
              <Link href="/notifications" className="btn" aria-label={`Notifications${unread ? `, ${unread} new` : ''}`} style={iconBtn}>
                <Icon name="bell" />
                {unread > 0 && <span style={{ ...badge, background: 'var(--live)', color: '#fff' }}>{unread > 9 ? '9+' : unread}</span>}
              </Link>
              <Link href="/cart" className="btn" aria-label={`Cart${inCart ? `, ${inCart} cards` : ''}`} style={iconBtn}>
                <Icon name="cart" />
                {inCart > 0 && <span className="gold" style={{ ...badge, color: '#0A1030' }}>{inCart}</span>}
              </Link>
              <Link href="/account" className="hdrUser" aria-label={`Your account, ${name}`} style={{ flex: 'none', display: 'flex', alignItems: 'center', gap: 8, padding: '3px 10px 3px 3px', borderRadius: 99, background: 'var(--soft)', border: '1px solid var(--line)', fontWeight: 600, fontSize: 13 }}>
                <span style={{ width: 28, height: 28, borderRadius: '50%', display: 'grid', placeItems: 'center', background: 'linear-gradient(135deg,#34D8C8,#1A3F90)', color: '#fff', fontSize: 12, fontWeight: 700 }}>{name.slice(0, 1).toUpperCase()}</span>
                <span className="hdrName">{name}</span>
              </Link>
            </>
          ) : (
            <>
              <Link href="/cart" className="btn" aria-label="Cart" style={iconBtn}><Icon name="cart" /></Link>
              <Link href="/join" className="btn gold" style={{ flex: 'none', display: 'inline-flex', alignItems: 'center', height: 36, padding: '0 14px', borderRadius: 10, fontWeight: 700, fontSize: 13, color: '#0A1030' }}>Join free</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
