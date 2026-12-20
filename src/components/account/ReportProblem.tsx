'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

const REASONS: Array<[string, string]> = [['damaged', 'Damaged'], ['wrong_item', 'Wrong card'], ['missing_item', 'Missing card'], ['not_arrived', 'Not arrived'], ['other', 'Something else']];

export function ReportProblem({ number }: { number: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('damaged');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const router = useRouter();
  if (!open) return <button className="btn btn-ghost h-11" onClick={() => setOpen(true)}>Report a problem</button>;
  return (
    <form className="pop flex flex-col gap-3" onSubmit={async (e) => {
      e.preventDefault(); setBusy(true); setErr('');
      const r = await fetch(`/api/orders/${number}/case`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reason, text }) }).then((x) => x.json());
      setBusy(false);
      if (!r.ok) return setErr(r.message);
      setOpen(false); router.refresh();
    }}>
      <div role="radiogroup" aria-label="What went wrong" className="flex flex-wrap gap-2">
        {REASONS.map(([k, l]) => (
          <button type="button" role="radio" aria-checked={reason === k} key={k} onClick={() => setReason(k)}
            className={`h-10 rounded-full border-[1.5px] px-4 text-sm font-semibold ${reason === k ? 'border-ink bg-ink text-white' : 'border-ink/15 bg-white'}`}>{l}</button>
        ))}
      </div>
      <label className="flex flex-col gap-1.5 text-[13px] font-semibold">Tell the seller what happened
        <textarea className="field h-28 py-3 font-normal" value={text} onChange={(e) => setText(e.target.value)} maxLength={1000} required />
      </label>
      <div className="flex gap-2"><button className="btn violet h-11" disabled={busy}>{busy ? 'Sending…' : 'Send to seller'}</button><button type="button" className="btn btn-ghost h-11" onClick={() => setOpen(false)}>Cancel</button></div>
      {err && <p role="alert" className="text-sm font-semibold text-lose">{err}</p>}
    </form>
  );
}
