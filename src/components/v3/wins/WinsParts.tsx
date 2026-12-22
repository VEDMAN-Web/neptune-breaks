'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

/** Wins & orders / Following / Reminders tabs. Each panel is rendered on the server. */
export function WinsTabs({ labels, panels, aside }: { labels: string[]; panels: React.ReactNode[]; aside: React.ReactNode }) {
  const [tab, setTab] = useState(0);
  return (
    <>
      <div role="tablist" aria-label="Your account" style={{ marginTop: 14, display: 'flex', gap: 22, borderBottom: '1px solid var(--line)', overflowX: 'auto' }}>
        {labels.map((l, i) => <button key={l} type="button" role="tab" aria-selected={tab === i} className={`tab${tab === i ? ' on' : ''}`} onClick={() => setTab(i)} style={{ whiteSpace: 'nowrap' }}>{l}</button>)}
      </div>
      <div className="wgrid" style={{ marginTop: 20, display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 320px', gap: 20, alignItems: 'start' }}>
        <div role="tabpanel" style={{ minWidth: 0 }}>{panels[tab]}</div>
        {aside}
      </div>
    </>
  );
}

export function AlertsSwitch({ on: initial }: { on: boolean }) {
  const [on, setOn] = useState(initial);
  return (
    <button type="button" role="switch" aria-checked={on} aria-label="Email alerts" onClick={async () => { const r = await fetch('/api/account/alerts', { method: 'POST' }).then((x) => x.json()).catch(() => ({})); if (r.ok) setOn(r.on); }}
      style={{ position: 'relative', width: 44, height: 24, borderRadius: 99, border: 0, cursor: 'pointer', transition: 'background .3s', background: on ? 'var(--teal)' : 'var(--soft2)' }}>
      <span style={{ position: 'absolute', top: 3, left: 3, width: 18, height: 18, borderRadius: '50%', background: '#fff', boxShadow: '0 1px 3px rgba(0,0,0,.25)', transition: 'transform .3s cubic-bezier(.34,1.5,.64,1)', transform: on ? 'translateX(20px)' : 'none' }} />
    </button>
  );
}

export function ReminderChip({ showId, on: initial }: { showId: string; on: boolean }) {
  const [on, setOn] = useState(initial);
  const router = useRouter();
  return (
    <button type="button" className={`chip${on ? ' on' : ''}`} aria-pressed={on} onClick={async () => { const r = await fetch(`/api/shows/${showId}/remind`, { method: 'POST' }).then((x) => x.json()).catch(() => ({})); if (r.ok) { setOn(r.reminding); router.refresh(); } }}>{on ? 'Reminder on' : 'Remind me'}</button>
  );
}

export function RetryPay({ orderId, label }: { orderId: string; label: string }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const router = useRouter();
  return (
    <span style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <button type="button" className="btn gold" disabled={busy} onClick={async () => {
        setBusy(true); setErr('');
        const r = await fetch(`/api/orders/${orderId}/retry`, { method: 'POST' }).then((x) => x.json()).catch(() => ({ ok: false, message: 'Try again' }));
        setBusy(false);
        if (!r.ok) setErr(r.message); else router.refresh();
      }} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', height: 40, padding: '0 16px', borderRadius: 11, border: 0, fontWeight: 700, fontSize: 13.5, color: '#0A1030', cursor: 'pointer' }}>{busy ? 'Paying…' : label}</button>
      {err && <span role="alert" style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--live)' }}>{err}</span>}
    </span>
  );
}
