'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function FollowButton({ sellerId, on: initial, followers: n, returnTo }: { sellerId: string; on: boolean; followers: number; returnTo: string }) {
  const [on, setOn] = useState(initial);
  const [count, setCount] = useState(n);
  const router = useRouter();
  return (
    <div className="flex items-center gap-3">
      <span className="num text-sm text-slate"><b className="text-ink">{count.toLocaleString('en-US')}</b> followers</span>
      <button aria-pressed={on} className={`btn h-12 px-6 font-bold ${on ? 'border-[1.5px] border-teal bg-teal-soft text-teal-ink' : 'btn-dark'}`} onClick={async () => {
        const r = await fetch(`/api/follow/${sellerId}`, { method: 'POST' });
        if (r.status === 401) return router.push(`/join?next=${encodeURIComponent(returnTo)}`);
        const j = await r.json(); if (j.ok) { setOn(j.following); setCount(j.followers); }
      }}>{on ? 'Following' : 'Follow'}</button>
    </div>
  );
}
