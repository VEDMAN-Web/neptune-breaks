'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { Engine, ItemView } from '@/server/engine';

export type Snapshot = Awaited<ReturnType<Engine['snapshot']>>;
export type Ack = { ok: boolean; message?: string; code?: string; minCents?: number; [k: string]: unknown };
export type Toast = { kind: 'outbid' | 'won' | 'info' | 'error' | 'giveaway'; text: string; at: number };

/** Live connection to one show. Keeps a corrected clock so every viewer sees the same countdown. */
export function useShow(showId: string) {
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [viewers, setViewers] = useState(0);
  const [connected, setConnected] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const [extendedAt, setExtendedAt] = useState(0);
  const skew = useRef(0);
  const sock = useRef<Socket | null>(null);

  const rejoin = useCallback(() => {
    sock.current?.emit('join', { showId }, (r: Ack & { snapshot?: Snapshot }) => {
      if (r.ok && r.snapshot) { skew.current = r.snapshot.serverNow - Date.now(); setSnap(r.snapshot); }
    });
  }, [showId]);

  useEffect(() => {
    const s = io({ path: '/rt', transports: ['websocket', 'polling'] });
    sock.current = s;
    s.on('connect', () => { setConnected(true); rejoin(); });
    s.on('disconnect', () => setConnected(false));
    s.on('viewers', setViewers);
    s.on('resync', rejoin);
    s.on('item', (item: ItemView, serverNow: number) => {
      skew.current = serverNow - Date.now();
      setSnap((p) => {
        if (!p) return p;
        const taken = new Set(p.taken);
        if (item.spotKey && item.status !== 'unsold') taken.add(item.spotKey);
        if (item.spotKey && item.status === 'unsold') taken.delete(item.spotKey);
        const sold = item.status === 'sold' && p.item?.status === 'live' && p.item.id === item.id
          ? [{ name: item.name, cents: item.finalCents, buyer: item.leaderName, spotKey: item.spotKey, mine: item.leaderId === p.me?.id }, ...p.sold]
          : p.sold;
        const myMaxCents = item.leaderId === p.me?.id ? p.myMaxCents : null;
        return { ...p, item, taken: [...taken], sold, myMaxCents };
      });
    });
    s.on('mymax', (d: { itemId: string; maxCents: number }) => setSnap((p) => (p && p.item?.id === d.itemId ? { ...p, myMaxCents: d.maxCents } : p)));
    s.on('extended', () => setExtendedAt(Date.now()));
    s.on('chat', (m: Snapshot['chat'][number]) => setSnap((p) => (p ? { ...p, chat: [...p.chat, m].slice(-50) } : p)));
    s.on('chat:removed', (d: { id: string }) => setSnap((p) => (p ? { ...p, chat: p.chat.filter((m) => m.id !== d.id) } : p)));
    s.on('outbid', (d: { by: string; cents: number }) => setToast({ kind: 'outbid', text: `Outbid by ${d.by} at $${d.cents / 100}. Bid again?`, at: Date.now() }));
    s.on('won', (d: { name: string; cents: number }) => setToast({ kind: 'won', text: `You won ${d.name} for $${d.cents / 100}!`, at: Date.now() }));
    s.on('giveaway', (g: Snapshot['giveaway']) => setSnap((p) => (p ? { ...p, giveaway: g && { ...g, entered: g.status === 'open' && p.giveaway?.id === g.id ? p.giveaway.entered : false } } : p)));
    s.on('giveaway:count', (d: { id: string; entrants: number }) => setSnap((p) => (p?.giveaway?.id === d.id ? { ...p, giveaway: { ...p.giveaway, entrants: d.entrants } } : p)));
    s.on('giveaway:won', (d: { prize: string }) => setToast({ kind: 'giveaway', text: `You won the giveaway: ${d.prize}!`, at: Date.now() }));
    s.on('show', (d: { status: 'live' | 'ended' }) => setSnap((p) => (p?.show ? { ...p, show: { ...p.show, status: d.status } } : p)));
    s.on('order', (d: { status: string; totalCents: number }) => setToast(d.status === 'paid'
      ? { kind: 'info', text: `Paid $${(d.totalCents / 100).toFixed(2)}. Your box ships soon.`, at: Date.now() }
      : { kind: 'error', text: 'Your card was declined. Fix it in Your wins within 24 hours.', at: Date.now() }));
    return () => { s.disconnect(); };
  }, [rejoin]);

  const emit = useCallback((event: string, data: Record<string, unknown>) => new Promise<Ack>((resolve) => {
    if (!sock.current?.connected) return resolve({ ok: false, message: 'Reconnecting… try again in a second' });
    sock.current.emit(event, data, (r: Ack) => resolve(r));
  }), []);

  /** After signing in, open a fresh connection so the server sees the new session cookie. */
  const reconnect = useCallback(() => new Promise<void>((resolve) => {
    const s = sock.current;
    if (!s) return resolve();
    s.once('connect', () => s.emit('join', { showId }, (r: Ack & { snapshot?: Snapshot }) => {
      if (r.ok && r.snapshot) { skew.current = r.snapshot.serverNow - Date.now(); setSnap(r.snapshot); }
      resolve();
    }));
    s.disconnect().connect();
  }), [showId]);

  const now = useCallback(() => Date.now() + skew.current, []);
  return { snap, setSnap, viewers, connected, toast, setToast, extendedAt, emit, now, rejoin, reconnect };
}
