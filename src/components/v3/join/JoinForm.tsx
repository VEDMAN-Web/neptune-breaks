'use client';
import { useEffect, useRef, useState } from 'react';

type Step = 'email' | 'code' | 'profile' | 'card' | 'done';
export type Readiness = { signedIn: boolean; profileDone: boolean; hasCard: boolean };
const H2: React.CSSProperties = { margin: 0, fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 700, fontSize: 'clamp(26px,2.6vw,34px)', textTransform: 'uppercase', letterSpacing: '.02em', lineHeight: 1 };
const GOLD: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontWeight: 700, fontSize: 13.5, borderRadius: 11, padding: '0 16px', height: 46, cursor: 'pointer', border: 0, whiteSpace: 'nowrap', color: '#0A1030', width: '100%' };
const LABEL: React.CSSProperties = { display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12.5, fontWeight: 600 };
const HINT: React.CSSProperties = { fontSize: 11.5, fontWeight: 500, color: 'var(--muted)' };

async function post(url: string, data?: unknown) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: data ? JSON.stringify(data) : undefined });
  return r.json().catch(() => ({ ok: false, message: 'Something went wrong. Try again.' }));
}

/** Join or sign in: email, 6-digit code, username and 18+, then a card only when needed to bid or buy. */
export function JoinForm({ start, next, needCard, mode }: { start: Readiness; next: string; needCard: boolean; mode: 'join' | 'signin' }) {
  const first: Step = !start.signedIn ? 'email' : !start.profileDone ? 'profile' : needCard && !start.hasCard ? 'card' : 'done';
  const [step, setStep] = useState<Step>(first);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [testCode, setTestCode] = useState('');
  const [username, setUsername] = useState('');
  const [dob, setDob] = useState('');
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [wait, setWait] = useState(0);
  const [testMode, setTestMode] = useState(false);
  const codeRef = useRef<HTMLInputElement>(null);

  // A full page load afterwards, so the header and live connections pick up the new session.
  useEffect(() => { if (step === 'done') window.location.href = next; }, [step, next]);
  useEffect(() => { if (step === 'code') codeRef.current?.focus(); if (step === 'card') void fetch('/api/card/mode').then((r) => r.json()).then((j) => setTestMode(!!j.testMode)).catch(() => {}); }, [step]);
  useEffect(() => { if (wait <= 0) return; const t = setTimeout(() => setWait((w) => w - 1), 1000); return () => clearTimeout(t); }, [wait]);

  const afterProfile = (r: Readiness) => setStep(needCard && !r.hasCard ? 'card' : 'done');
  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault(); setBusy(true); setErr('');
    const r = await post('/api/auth/code', { email });
    setBusy(false);
    if (!r.ok) return setErr(r.message);
    setStep('code'); setCode(''); setWait(30); setTestCode(r.testCode ?? '');
  }
  async function verify(value: string) {
    setBusy(true); setErr('');
    const r = await post('/api/auth/verify', { email, code: value });
    setBusy(false);
    if (!r.ok) { setErr(r.message); setCode(''); return; }
    if (!r.profileDone) setStep('profile'); else afterProfile(r);
  }
  async function saveProfile(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr('');
    const r = await post('/api/auth/profile', { username: username.trim(), dob, agree });
    setBusy(false);
    if (!r.ok) return setErr(r.message);
    afterProfile(r);
  }
  async function addCard(declines?: boolean) {
    setBusy(true); setErr('');
    const setup = await post('/api/card/setup', { next });
    if (setup.url) { window.location.href = setup.url; return; }
    if (!setup.testMode) { setBusy(false); return setErr(setup.message ?? 'Could not open the card form'); }
    const r = await post('/api/card/test', { declines: !!declines });
    setBusy(false);
    if (!r.ok) return setErr(r.message);
    setStep('done');
  }

  const order: Step[] = needCard ? ['email', 'code', 'profile', 'card'] : ['email', 'code', 'profile'];
  const labels: Record<string, string> = { email: 'Email', code: 'Code', profile: 'Username', card: 'Card' };
  const at = Math.max(0, order.indexOf(step === 'done' ? order[order.length - 1] : step));

  return (
    <>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 600, letterSpacing: '.04em' }}>
          {order.map((s, i) => <span key={s} style={{ color: i <= at ? 'var(--ink)' : 'var(--muted)', transition: 'color .3s' }}>{i + 1} · {labels[s]}</span>)}
        </div>
        <div className="bar"><span style={{ width: `${Math.round(((at + 1) / order.length) * 100)}%` }} /></div>
      </div>

      {step === 'email' && (
        <form onSubmit={sendCode} className="pop" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 style={H2}>{mode === 'signin' ? 'Welcome back' : 'Join or sign in'}</h2>
          <p style={{ margin: 0, color: 'var(--muted)' }}>No password. We email you a 6-digit code.</p>
          <label style={LABEL}>Email<input className="field" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" style={{ height: 46 }} /></label>
          <button className="btn gold" disabled={busy} style={GOLD}>{busy ? 'Sending…' : 'Email me a code'}</button>
        </form>
      )}

      {step === 'code' && (
        <div className="pop" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 style={H2}>Check your email</h2>
          <p style={{ margin: 0, color: 'var(--muted)' }}>We sent a code to <b style={{ color: 'var(--ink)' }}>{email}</b>. It works for 10 minutes.</p>
          {testCode && <p style={{ margin: 0, borderRadius: 10, padding: '8px 12px', fontSize: 13, background: 'rgba(232,199,102,.18)' }}>Test server, no email sent. Your code is <b>{testCode}</b></p>}
          <div style={{ position: 'relative' }}>
            <label htmlFor="otp" className="sr">6-digit code</label>
            <input id="otp" ref={codeRef} value={code} inputMode="numeric" autoComplete="one-time-code" maxLength={6} disabled={busy}
              onChange={(e) => { const v = e.target.value.replace(/\D/g, '').slice(0, 6); setCode(v); if (v.length === 6) void verify(v); }}
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0 }} />
            <div aria-hidden="true" style={{ display: 'flex', gap: 8, pointerEvents: 'none' }}>
              {Array.from({ length: 6 }, (_, i) => (
                <span key={i} className="bc" style={{ width: 48, height: 56, borderRadius: 12, display: 'grid', placeItems: 'center', fontSize: 28, background: 'var(--glass-bg)', transition: 'all .25s', border: `1px solid ${i === code.length ? 'var(--teal)' : 'var(--line)'}`, boxShadow: i === code.length ? '0 0 0 4px rgba(var(--teal-rgb),.15)' : undefined }}>{code[i] ?? ''}</span>
              ))}
            </div>
          </div>
          <button type="button" className="btn gold" disabled={busy || code.length < 6} onClick={() => void verify(code)} style={GOLD}>{busy ? 'Checking…' : 'Sign in'}</button>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 12.5 }}>
            <button type="button" className="lnk" disabled={wait > 0 || busy} onClick={() => void sendCode()} style={{ background: 'none', border: 0, cursor: 'pointer', padding: 0, opacity: wait > 0 ? 0.5 : 1 }}>{wait > 0 ? `Resend in 0:${String(wait).padStart(2, '0')}` : 'Resend code'}</button>
            <button type="button" className="lnk" onClick={() => { setStep('email'); setErr(''); }} style={{ background: 'none', border: 0, cursor: 'pointer', padding: 0 }}>Use a different email</button>
          </div>
        </div>
      )}

      {step === 'profile' && (
        <form onSubmit={saveProfile} className="pop" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <span className="gold" style={{ width: 54, height: 54, borderRadius: '50%', display: 'grid', placeItems: 'center' }}><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#0A1030" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7" /></svg></span>
          <h2 style={H2}>You&apos;re in</h2>
          <p style={{ margin: 0, color: 'var(--muted)' }}>Pick a username and you can bid in the next show.</p>
          <label style={LABEL}>Username<input className="field" required value={username} onChange={(e) => setUsername(e.target.value)} placeholder="e.g. tay.collects" autoComplete="username" style={{ height: 46 }} /><span style={HINT}>Shown in chat and when you win.</span></label>
          <label style={LABEL}>Date of birth<input className="field" type="date" required value={dob} onChange={(e) => setDob(e.target.value)} max={new Date().toISOString().slice(0, 10)} style={{ height: 46 }} /><span style={HINT}>You must be 18 or older to bid or buy.</span></label>
          <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, fontSize: 13, cursor: 'pointer', padding: 12, borderRadius: 12, border: '1px solid var(--line)', background: 'var(--glass-bg)' }}>
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} style={{ width: 18, height: 18, marginTop: 1, accentColor: '#E8C766', flex: 'none' }} />
            <span>I agree to the <a className="lnk" href="/rules" target="_blank">bidding rules, terms and privacy policy</a>.</span>
          </label>
          <button className="btn gold" disabled={busy || !agree} style={{ ...GOLD, opacity: agree ? 1 : 0.55 }}>{busy ? 'Saving…' : 'Continue'}</button>
        </form>
      )}

      {step === 'card' && (
        <div className="pop" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={H2}>Add a card to bid</h2>
          <p style={{ margin: 0, color: 'var(--muted)' }}>Nothing is charged now. You pay once, when the show ends, only for what you win.</p>
          <button type="button" className="btn gold" disabled={busy} onClick={() => void addCard(false)} style={GOLD}>{busy ? 'Opening…' : 'Add card'}</button>
          {testMode && <p style={{ margin: 0, fontSize: 12, color: 'var(--muted)', padding: 10, borderRadius: 10, border: '1px dashed var(--line)' }}>Test mode: Add card saves a test Visa 4242. <button type="button" className="lnk" disabled={busy} onClick={() => void addCard(true)} style={{ background: 'none', border: 0, cursor: 'pointer', padding: 0 }}>Use a card that declines</button></p>}
          <p style={{ margin: 0, fontSize: 12, fontWeight: 600, color: 'var(--muted)' }}>Cards are saved by Stripe. We never see your card number.</p>
        </div>
      )}

      {step === 'done' && <p className="pop" style={{ margin: 0, fontWeight: 700 }}>All set. Taking you back…</p>}
      {err && <p role="alert" className="pop" style={{ margin: 0, borderRadius: 10, padding: '8px 12px', fontSize: 13, fontWeight: 600, color: 'var(--live)', background: 'rgba(229,41,75,.08)' }}>{err}</p>}
    </>
  );
}
