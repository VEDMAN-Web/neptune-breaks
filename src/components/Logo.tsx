import Link from 'next/link';

/** compact: in the site header, the name hides when the header is phone-narrow. */
export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2.5" aria-label="Neptune Breaks home">
      <span className="gold grid h-9 w-9 place-items-center rounded-[10px]">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0A1030" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 22V6" /><path d="M5 4v5a7 7 0 0 0 14 0V4" /><path d="M12 2l-2 4h4z" /><path d="M5 4l-1.5 2.5M5 4l1.5 2.5M19 4l-1.5 2.5M19 4l1.5 2.5" /></svg>
      </span>
      <span className={`display whitespace-nowrap text-[23px] tracking-[.06em] ${compact ? 'hidden @md:inline' : ''}`}>Neptune <span className="goldtext">Breaks</span></span>
    </Link>
  );
}
