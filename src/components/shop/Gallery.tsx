'use client';
import { useState } from 'react';
import { CardImage } from '@/components/CardImage';

const LABELS = ['Front', 'Back', 'In the slab'];

/** Big picture with thumbnails underneath. Tap a thumbnail to switch. */
export function Gallery({ photos, alt, art }: { photos: string[]; alt: string; art: string }) {
  const [i, setI] = useState(0);
  if (!photos.length) return <CardImage alt={alt} art={art} className="aspect-[5/7] w-full max-w-[360px]" />;
  return (
    <div className="flex w-full max-w-[380px] flex-col items-center gap-4">
      <div className="relative flex aspect-[5/7] w-full items-center justify-center">
        <CardImage key={photos[i]} src={photos[i]} alt={`${alt}, ${LABELS[i] ?? `photo ${i + 1}`}`} className="pop h-full w-full" priority />
      </div>
      {photos.length > 1 && (
        <div role="group" aria-label="Photos" className="flex gap-3">
          {photos.map((p, k) => (
            <button key={p} onClick={() => setI(k)} aria-pressed={i === k} aria-label={LABELS[k] ?? `Photo ${k + 1}`}
              className={`h-24 w-[70px] rounded-xl border-2 bg-white/70 p-1 ${i === k ? 'border-violet' : 'border-transparent'}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={p} alt="" className="h-full w-full object-contain" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
