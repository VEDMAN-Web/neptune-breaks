'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function Follow({ sellerId, on: initial, returnTo }: { sellerId: string; on: boolean; returnTo: string }) {
  const [on, setOn] = useState(initial);
  const router = useRouter();
  return (
    <button type="button" className="lnk" aria-pressed={on} style={{ fontSize: 12.5, background: 'none', border: 0, cursor: 'pointer', padding: 0 }} onClick={async () => {
      const r = await fetch(`/api/follow/${sellerId}`, { method: 'POST' });
      if (r.status === 401) return router.push(`/join?next=${encodeURIComponent(returnTo)}`);
      const j = await r.json().catch(() => ({})); if (j.ok) setOn(j.following);
    }}>{on ? 'Following' : 'Follow'}</button>
  );
}
