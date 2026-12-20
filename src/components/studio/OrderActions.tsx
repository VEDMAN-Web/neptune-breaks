'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

export function OrderActions({ id, fulfilment }: { id: string; fulfilment: string }) {
  const [carrier, setCarrier] = useState('USPS');
  const [num, setNum] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const router = useRouter();
  async function go(action: 'pack' | 'ship' | 'deliver') {
    setBusy(true); setErr('');
    const r = await fetch(`/api/studio/orders/${id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, carrier, number: num }) }).then((x) => x.json());
    setBusy(false);
    if (!r.ok) return setErr(r.message);
    router.refresh();
  }
  return (
    <div className="flex flex-col gap-2">
      {fulfilment === 'unfulfilled' && <button className="btn btn-ghost h-10 w-fit px-4 text-sm" disabled={busy} onClick={() => void go('pack')}>Mark packed</button>}
      {(fulfilment === 'unfulfilled' || fulfilment === 'packed') && (
        <form className="flex flex-wrap gap-2" onSubmit={(e) => { e.preventDefault(); void go('ship'); }}>
          <label className="sr-only" htmlFor={`car-${id}`}>Carrier</label>
          <select id={`car-${id}`} className="field h-10 w-28 py-0 text-sm" value={carrier} onChange={(e) => setCarrier(e.target.value)}>{['USPS', 'UPS', 'FedEx', 'DHL'].map((c) => <option key={c}>{c}</option>)}</select>
          <label className="sr-only" htmlFor={`num-${id}`}>Tracking number</label>
          <input id={`num-${id}`} className="field h-10 min-w-[200px] flex-1 text-sm" value={num} onChange={(e) => setNum(e.target.value)} placeholder="Tracking number" />
          <button className="btn btn-dark h-10 px-4 text-sm" disabled={busy || num.length < 8}>Mark shipped</button>
        </form>
      )}
      {fulfilment === 'shipped' && <button className="btn btn-ghost h-10 w-fit px-4 text-sm" disabled={busy} onClick={() => void go('deliver')}>Mark delivered</button>}
      {err && <p role="alert" className="text-sm font-semibold text-lose">{err}</p>}
    </div>
  );
}
