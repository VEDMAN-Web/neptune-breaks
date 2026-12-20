import Link from 'next/link';

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 shrink-0">
      <span className="violet grid h-9 w-9 place-items-center rounded-[11px]">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21V7M6 5v4a6 6 0 0 0 12 0V5M12 3v4M9 17h6" /></svg>
      </span>
      <span className="text-[19px] font-bold whitespace-nowrap tracking-tight">Neptune Breaks</span>
    </Link>
  );
}
