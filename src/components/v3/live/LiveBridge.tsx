'use client';
import { useEffect, useRef } from 'react';
import { useShow } from '@/lib/useShow';
import type { LiveItem, LiveState } from './LiveContext';

/** Keeps the shared live state in step with the show's socket. */
export function LiveBridge({ showId, set }: { showId: string; set: React.Dispatch<React.SetStateAction<LiveState>> }) {
  const { snap, viewers, now } = useShow(showId);
  const last = useRef<string>('');
  useEffect(() => { set((p) => ({ ...p, viewers })); }, [viewers, set]);
  useEffect(() => {
    if (!snap) return;
    const it = snap.item;
    const item: LiveItem | null = it ? { id: it.id, name: it.name, spotKey: it.spotKey, status: it.status, currentCents: it.currentCents, minNextCents: it.minNextCents, leaderName: it.leaderName, endsAt: it.endsAt, bidCount: it.bidCount } : null;
    const sold: Record<string, number | null> = {};
    for (const s of snap.sold) if (s.spotKey) sold[s.spotKey] = s.cents;
    set((p) => {
      let bids = p.bids;
      const sig = it ? `${it.id}:${it.currentCents}:${it.leaderName}` : '';
      if (!last.current && snap.bids) bids = snap.bids.map((b) => ({ who: b.who, cents: b.cents, key: `${it?.id}-${b.seq}` }));
      else if (it && sig !== last.current && it.currentCents != null && it.leaderName) {
        bids = it.id === p.item?.id ? [{ who: it.leaderName, cents: it.currentCents, key: sig }, ...p.bids].slice(0, 5) : [{ who: it.leaderName, cents: it.currentCents, key: sig }];
      } else if (it && it.id !== p.item?.id) bids = [];
      last.current = sig;
      return { ...p, live: snap.show?.status === 'live', item, sold, bids, skew: now() - Date.now() };
    });
  }, [snap, set, now]);
  return null;
}
