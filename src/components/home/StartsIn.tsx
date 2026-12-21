'use client';
import { useEffect, useState } from 'react';

/** "Starts in 2:14:33" chip that counts down to the show start. */
export function StartsIn({ at }: { at: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  if (now == null) return null;
  const s = Math.max(0, Math.floor((new Date(at).getTime() - now) / 1000));
  if (s === 0) return <>Starting soon</>;
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  const p = (n: number) => String(n).padStart(2, '0');
  return <>Starts in {d > 0 ? `${d}d ${h}h` : `${h}:${p(m)}:${p(sec)}`}</>;
}
