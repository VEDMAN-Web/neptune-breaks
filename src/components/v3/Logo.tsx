import Link from 'next/link';

export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <span className="gold" style={{ width: size, height: size, borderRadius: 9, display: 'grid', placeItems: 'center', boxShadow: '0 8px 18px -10px rgba(184,137,43,.8)', flex: 'none' }}>
      <svg width={size * 0.56} height={size * 0.56} viewBox="0 0 24 24" fill="none" stroke="#0A1030" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 22V6" /><path d="M5 4v5a7 7 0 0 0 14 0V4" /><path d="M12 2l-2 4h4z" /><path d="M5 4l-1.5 2.5M5 4l1.5 2.5M19 4l-1.5 2.5M19 4l1.5 2.5" /></svg>
    </span>
  );
}

export function Logo({ name = 'Neptune Breaks' }: { name?: string }) {
  const [first, ...rest] = name.split(' ');
  return (
    <Link href="/" aria-label={`${name} home`} style={{ display: 'flex', alignItems: 'center', gap: 9, color: 'var(--ink)' }}>
      <LogoMark />
      <span className="bc logoText" style={{ fontSize: 21, whiteSpace: 'nowrap', letterSpacing: '.06em' }}>{first} {rest.length > 0 && <span className="goldtext">{rest.join(' ')}</span>}</span>
    </Link>
  );
}
