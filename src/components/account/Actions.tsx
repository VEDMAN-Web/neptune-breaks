'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function RetryPayment({ orderId, label }: { orderId: string; label: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const router = useRouter();
  return (
    <div className="flex flex-col gap-2">
      <button className="btn gold h-12 font-bold" disabled={busy} onClick={async () => {
        setBusy(true); setErr('');
        const r = await fetch(`/api/orders/${orderId}/retry`, { method: 'POST' }).then((x) => x.json());
        setBusy(false);
        if (!r.ok) setErr(r.message); else router.refresh();
      }}>{busy ? 'Paying…' : label}</button>
      {err && <p role="alert" className="text-sm font-semibold text-lose">{err}</p>}
    </div>
  );
}

export function SignOut() {
  return (
    <button className="btn btn-ghost h-11" onClick={async () => { await fetch('/api/auth/signout', { method: 'POST' }); window.location.href = '/'; }}>Sign out</button>
  );
}

export function ReceivedButton({ number }: { number: string }) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  return <button className="btn btn-dark h-11 w-fit px-5" disabled={busy} onClick={async () => { setBusy(true); await fetch(`/api/orders/${number}/received`, { method: 'POST' }); setBusy(false); router.refresh(); }}>I got my box</button>;
}
