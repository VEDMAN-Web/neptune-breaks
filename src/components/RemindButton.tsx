'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function RemindButton({ showId, on: initial, count, big = false, returnTo }: { showId: string; on: boolean; count?: number; big?: boolean; returnTo: string }) {
  const [on, setOn] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [n, setN] = useState(count);
  const router = useRouter();
  async function toggle() {
    setBusy(true);
    const r = await fetch(`/api/shows/${showId}/remind`, { method: 'POST' });
    setBusy(false);
    if (r.status === 401) return router.push(`/join?next=${encodeURIComponent(returnTo)}`);
    const j = await r.json();
    if (j.ok) { setOn(j.reminding); setN(j.count); }
  }
  return (
    <button onClick={toggle} disabled={busy} aria-pressed={on}
      className={`btn ${big ? 'h-14 rounded-[18px] px-6 text-[17px] font-bold' : 'w-full whitespace-nowrap rounded-[14px] px-3 text-sm'} ${on ? 'border-[1.5px] border-teal bg-teal-soft text-teal-ink' : big ? 'gold' : 'btn-ghost'}`}>
      {on
        ? <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
        : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21h4" /></svg>}
      {on ? 'Reminder set' : 'Remind me'}
      {big && n != null && <span className="sr-only">{n} people reminded</span>}
    </button>
  );
}
