'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

/** A button that posts to an admin API and refreshes the page. Asks first when `confirm` is set. */
export function ActionButton({ url, body, label, tone = 'ghost', confirm: ask, prompt }: { url: string; body: Record<string, unknown>; label: string; tone?: 'ghost' | 'dark' | 'danger' | 'gold'; confirm?: string; prompt?: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const router = useRouter();
  const cls = { ghost: 'btn-ghost', dark: 'btn-dark', danger: 'bg-lose text-white', gold: 'gold font-bold' }[tone];
  return (
    <span className="inline-flex flex-col gap-1">
      <button className={`btn h-9 px-3.5 text-sm ${cls}`} disabled={busy} onClick={async () => {
        if (ask && !confirm(ask)) return;
        const note = prompt ? window.prompt(prompt) ?? undefined : undefined;
        if (prompt && note === undefined) return;
        setBusy(true); setErr('');
        const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, ...(note ? { note } : {}) }) }).then((x) => x.json()).catch(() => ({ ok: false, message: 'Try again' }));
        setBusy(false);
        if (!r.ok) setErr(r.message); else router.refresh();
      }}>{busy ? '…' : label}</button>
      {err && <span role="alert" className="text-xs font-semibold text-lose">{err}</span>}
    </span>
  );
}
