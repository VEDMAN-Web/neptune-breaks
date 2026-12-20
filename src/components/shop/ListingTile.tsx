import Link from 'next/link';
import { CardImage } from '@/components/CardImage';
import { usd } from '@/lib/money';

export type TileListing = { slug: string; title: string; grade: string; priceCents: number; art: string; status: string; photos?: string[] };

export function ListingTile({ l }: { l: TileListing }) {
  return (
    <Link href={`/card/${l.slug}`} className="glass lift-card flex flex-col gap-2.5 rounded-[18px] p-3">
      <span className="tilt relative block aspect-[5/7] overflow-hidden rounded-[12px]">
        <CardImage src={l.photos?.[0]} alt={l.title} art={l.art} className="h-full w-full" />
        <span aria-hidden className="glare pointer-events-none absolute inset-0 bg-[linear-gradient(110deg,transparent_30%,rgba(255,255,255,.5)_48%,transparent_62%)]" />
        {l.status === 'sold' && <span className="display absolute inset-0 grid place-items-center bg-card/70 text-2xl">Sold</span>}
      </span>
      <span className="line-clamp-2 min-h-[2.5em] px-0.5 text-[13px] font-semibold leading-tight">{l.title}</span>
      <span className="flex items-center justify-between gap-2 px-0.5">
        <span className="display rounded-md bg-ink px-1.5 py-0.5 text-[13px] tracking-wide text-paper">{l.grade}</span>
        <span className="display goldtext num text-[22px]">{usd(l.priceCents)}</span>
      </span>
    </Link>
  );
}
