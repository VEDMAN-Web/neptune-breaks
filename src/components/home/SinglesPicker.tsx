'use client';
import { useState } from 'react';
import { ListingTile, type TileListing } from '@/components/shop/ListingTile';

type L = TileListing & { id: string; sport: string };

/** Fresh singles with sport chips, as on the home design. */
export function SinglesPicker({ items }: { items: L[] }) {
  const sports = ['All', ...Array.from(new Set(items.map((i) => i.sport)))];
  const [pick, setPick] = useState('All');
  const shown = items.filter((i) => pick === 'All' || i.sport === pick).slice(0, 6);
  return (
    <>
      <div role="group" aria-label="Filter by sport" className="flex flex-wrap gap-2">
        {sports.map((s) => (
          <button key={s} type="button" onClick={() => setPick(s)} aria-pressed={pick === s}
            className={`min-h-[38px] rounded-full border px-3.5 text-[13px] font-semibold transition-colors ${pick === s ? 'border-gold bg-gold text-[#0A1030]' : 'border-ink/15 bg-card/40 text-slate hover:text-ink'}`}>
            {s}
          </button>
        ))}
      </div>
      <div className="mt-1 grid w-full basis-full grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {shown.map((l) => <ListingTile key={l.id} l={l} />)}
      </div>
    </>
  );
}
