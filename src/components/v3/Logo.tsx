import Link from 'next/link';
import { BrandLogo, BrandMark } from '@/components/brand/Brand';

/** The logo as a link home. If the admin changes the site name, the new name is written beside the symbol. */
export function Logo({ name = 'Neptune Breaks', height = 42 }: { name?: string; height?: number }) {
  return (
    <Link href="/" className="brandLink" aria-label={`${name} home`} style={{ display: 'flex', alignItems: 'center', gap: 9, flex: 'none', color: 'var(--ink)' }}>
      {name === 'Neptune Breaks'
        ? <BrandLogo height={height} />
        : <><BrandMark height={height - 4} /><span className="bc logoText" style={{ fontSize: 20, whiteSpace: 'nowrap', letterSpacing: '.06em' }}>{name}</span></>}
    </Link>
  );
}
