'use client';
import dynamic from 'next/dynamic';
import { createContext, useContext, useState } from 'react';

export type LiveItem = { id: string; name: string; spotKey: string | null; status: 'live' | 'sold' | 'unsold'; currentCents: number | null; minNextCents: number | null; leaderName: string | null; endsAt: number; bidCount: number };
export type LiveState = {
  showId: string | null;
  slug: string | null;
  live: boolean;
  viewers: number;
  item: LiveItem | null;
  bids: { who: string; cents: number; key: string }[];
  /** Spot key to sold price in cents, for the spot board. */
  sold: Record<string, number | null>;
  skew: number;
};

const Ctx = createContext<LiveState | null>(null);
// The socket code only downloads when a show is actually live.
const Bridge = dynamic(() => import('./LiveBridge').then((m) => m.LiveBridge), { ssr: false });

/** Shares one live connection between the hero player, the stats and the spot board. */
export function LiveProvider({ initial, children }: { initial: LiveState; children: React.ReactNode }) {
  const [state, setState] = useState(initial);
  return (
    <Ctx.Provider value={state}>
      {initial.live && initial.showId && <Bridge showId={initial.showId} set={setState} />}
      {children}
    </Ctx.Provider>
  );
}

export function useLive() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useLive needs LiveProvider');
  return s;
}
