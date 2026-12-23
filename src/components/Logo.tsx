import Link from 'next/link';
import { BrandLogo, BrandMark } from './brand/Brand';

/** compact: in the site header, the name hides when the header is phone-narrow. */
export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="flex shrink-0 items-center" aria-label="Neptune Breaks home">
      <BrandLogo height={44} className={compact ? 'hidden @md:block' : undefined} />
      {compact && <BrandMark height={40} className="@md:hidden" />}
    </Link>
  );
}
