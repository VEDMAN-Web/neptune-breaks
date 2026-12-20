'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function CaseActions({ id, totalCents, api = '/api/studio/cases' }: { id: string; totalCents: number; api?: string }) {
  const [text, setText] = useState('');
  const [amount, setAmount] = useState((totalCents / 100).toFixed(2));
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const router = useRouter();
  async function go(action: 'reply' | 'refund' | 'close') {
    if (action === 'refund' && !confirm(`Refund $${amount} to the buyer’s card?`)) return;
    setBusy(true); setErr('');
    const r = await fetch(`${api}/${id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, text, amountCents: Math.round(Number(amount) * 100) }) }).then((x) => x.json());
    setBusy(false);
    if (!r.ok) return setErr(r.message);
    setText(''); router.refresh();
  }
  return (
    <div className="flex flex-col gap-2">
      <label className="sr-only" htmlFor={`reply-${id}`}>Reply</label>
      <textarea id={`reply-${id}`} className="field h-20 py-2 text-sm" value={text} onChange={(e) => setText(e.target.value)} placeholder="Write to the buyer…" maxLength={1000} />
      <div className="flex flex-wrap items-center gap-2">
        <button className="btn btn-dark h-10 px-4 text-sm" disabled={busy || text.trim().length < 2} onClick={() => void go('reply')}>Send reply</button>
        <span className="flex items-center gap-1 text-sm">Refund $<input aria-label="Refund amount" className="field num h-10 w-24 text-sm" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} /></span>
        <button className="btn h-10 bg-lose px-4 text-sm text-white" disabled={busy} onClick={() => void go('refund')}>Refund</button>
        <button className="btn btn-ghost h-10 px-4 text-sm" disabled={busy} onClick={() => void go('close')}>Close</button>
      </div>
      {err && <p role="alert" className="text-sm font-semibold text-lose">{err}</p>}
    </div>
  );
}
