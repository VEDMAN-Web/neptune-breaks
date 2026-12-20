'use client';
import { useState } from 'react';
import { JoinFlow } from '@/components/JoinFlow';

export function CardSection({ card }: { card: string | null }) {
  const [open, setOpen] = useState(false);
  return (
    <div id="card" className="glass flex flex-col gap-3 rounded-[22px] p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span><b>Card</b><br /><span className="text-slate">{card ?? 'No card yet. You add one at your first bid.'}</span></span>
        {!open && <button className="btn btn-ghost h-11" onClick={() => setOpen(true)}>{card ? 'Change card' : 'Add card'}</button>}
      </div>
      {open && <JoinFlow start={{ signedIn: true, profileDone: true, hasCard: false }} needCard returnTo="/account" onDone={() => window.location.reload()} />}
    </div>
  );
}
