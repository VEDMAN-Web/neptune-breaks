'use client';
import { useState } from 'react';
import { Icon } from '../Icon';

const base: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, fontWeight: 600, padding: '0 10px', height: 32, borderRadius: 9, cursor: 'pointer', whiteSpace: 'nowrap', transition: 'all .25s' };

/** Remind me toggle for the showcase cards on the home page. */
export function DemoRemind({ on: initial = false }: { on?: boolean }) {
  const [on, setOn] = useState(initial);
  return (
    <button type="button" aria-pressed={on} onClick={() => setOn(!on)} style={on ? { ...base, background: 'rgba(var(--teal-rgb),.14)', border: '1px solid var(--teal)', color: 'var(--teal)' } : { ...base, background: 'transparent', border: '1px solid var(--gold-line)', color: 'var(--gold-ink)' }}>
      <Icon name="bell" size={13} />{on ? 'Reminder set' : 'Remind me'}
    </button>
  );
}
