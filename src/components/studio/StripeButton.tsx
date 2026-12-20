'use client';
import { useState } from 'react';

export function StripeButton({ label }: { label: string }) {
  const [busy, setBusy] = useState(false);
  return <button className="btn btn-dark h-11 px-5" disabled={busy} onClick={async () => { setBusy(true); const r = await fetch('/api/sell/stripe', { method: 'POST' }).then((x) => x.json()); if (r.url) window.location.href = r.url; else setBusy(false); }}>{busy ? 'Opening Stripe…' : label}</button>;
}
