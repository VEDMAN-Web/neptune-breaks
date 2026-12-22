'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Icon } from './Icon';

const base: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600, padding: '0 10px', height: 32, borderRadius: 9, cursor: 'pointer', whiteSpace: 'nowrap', transition: 'all .25s' };
const OFF: React.CSSProperties = { ...base, background: 'transparent', border: '1px solid var(--gold-line)', color: 'var(--gold-ink)' };
const ON: React.CSSProperties = { ...base, background: 'rgba(var(--teal-rgb),.14)', border: '1px solid var(--teal)', color: 'var(--teal)' };

/** Remind me / Reminder set toggle from the design. Sends visitors who are signed out to join first. */
export function Remind({ showId, on: initial, returnTo = '/' }: { showId: string; on: boolean; returnTo?: string }) {
  const [on, setOn] = useState(initial);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function toggle() {
    setBusy(true);
    const r = await fetch(`/api/shows/${showId}/remind`, { method: 'POST' });
    setBusy(false);
    if (r.status === 401) return router.push(`/join?next=${encodeURIComponent(returnTo)}`);
    const j = await r.json().catch(() => ({}));
    if (j.ok) setOn(j.reminding);
  }
  return (
    <button type="button" onClick={toggle} disabled={busy} aria-pressed={on} style={on ? ON : OFF}>
      <Icon name={on ? 'check' : 'bell'} size={13} stroke={on ? 2.6 : 2} />{on ? 'Reminder set' : 'Remind me'}
    </button>
  );
}
