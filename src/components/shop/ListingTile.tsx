import Link from 'next/link';
import { CardImage } from '@/components/CardImage';
import { usd } from '@/lib/money';

export type TileListing = { slug: string; title: string; grade: string; priceCents: number; art: string; status: string; photos?: string[] };

export function ListingTile({ l }: { l: TileListing }) {
  return (
    <Link href={`/card/${l.slug}`} className="group flex flex-col gap-2.5">
      <span className="lift relative block aspect-[5/7]">
        <CardImage src={l.photos?.[0]} alt={l.title} art={l.art} className="h-full w-full" />
        {l.status === 'sold' && <span className="absolute inset-0 grid place-items-center rounded-[15px] bg-white/60 text-lg font-bold">Sold</span>}
      </span>
      <span className="flex flex-col gap-1 px-1">
        <span className="truncate text-sm font-semibold">{l.title}</span>
        <span className="flex items-center justify-between gap-2">
          <span className="rounded-md bg-ink px-1.5 py-0.5 text-[11px] font-bold text-white">{l.grade}</span>
          <span className="num text-lg font-bold">{usd(l.priceCents)}</span>
        </span>
      </span>
    </Link>
  );
}
