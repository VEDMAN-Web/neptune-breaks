'use client';
import { useEffect, useRef, useState } from 'react';

type Step = 'email' | 'code' | 'profile' | 'card' | 'done';
export type Readiness = { signedIn: boolean; profileDone: boolean; hasCard: boolean };

async function post(url: string, data?: unknown) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: data ? JSON.stringify(data) : undefined });
  return r.json().catch(() => ({ ok: false, message: 'Something went wrong. Try again.' }));
}

/**
 * Join / sign in in as few steps as possible: email → 6-digit code → name + 18+ → card.
 * `needCard` is true when the person is trying to bid; the card step is skipped otherwise.
 */
export function JoinFlow({ start, needCard, returnTo, onDone, mode = 'join' }: {
  start: Readiness; needCard: boolean; returnTo: string; onDone: () => void; mode?: 'join' | 'signin';
}) {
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
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => { if (step === 'done') onDone(); }, [step, onDone]);
  useEffect(() => { if (step === 'code') codeRef.current?.focus(); }, [step]);
  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const afterProfile = (r: Readiness) => setStep(needCard && !r.hasCard ? 'card' : 'done');

  async function sendCode(e?: React.FormEvent) {
    e?.preventDefault();
    setBusy(true); setErr('');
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
    e.preventDefault();
    setBusy(true); setErr('');
    const r = await post('/api/auth/profile', { username: username.trim(), dob, agree });
    setBusy(false);
    if (!r.ok) return setErr(r.message);
    afterProfile(r);
  }

  async function addCard(declines?: boolean) {
    setBusy(true); setErr('');
    const setup = await post('/api/card/setup', { next: returnTo });
    if (setup.url) { window.location.href = setup.url; return; } // Stripe's own card page
    if (!setup.testMode) { setBusy(false); return setErr(setup.message ?? 'Could not open the card form'); }
    const r = await post('/api/card/test', { declines: !!declines });
    setBusy(false);
    if (!r.ok) return setErr(r.message);
    setStep('done');
  }

  const label = 'flex flex-col gap-1.5 text-[13px] font-semibold';
  return (
    <div className="flex flex-col gap-4">
      {step === 'email' && (
        <form onSubmit={sendCode} className="pop flex flex-col gap-4">
          <h2 className="text-[26px] font-bold">{mode === 'signin' ? 'Welcome back' : 'Join free'}</h2>
          <p className="-mt-2 text-sm text-slate">We email you a 6-digit code. No password to remember.</p>
          <label className={label}>Email
            <input className="field font-normal" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </label>
          <button className="btn gold h-[54px] text-base font-bold" disabled={busy}>{busy ? 'Sending…' : 'Send my code'}</button>
        </form>
      )}

      {step === 'code' && (
        <div className="pop flex flex-col gap-3">
          <h2 className="text-[26px] font-bold">Check your email</h2>
          <p className="-mt-1 text-sm text-slate">We sent a code to <b className="text-ink">{email}</b></p>
          {testCode && <p className="rounded-xl bg-amber-100 px-3 py-2 text-sm">Test server, no email sent. Your code is <b className="num">{testCode}</b></p>}
          <label htmlFor="otp" className="text-[13px] font-semibold">6-digit code</label>
          <div className="relative">
            <input id="otp" ref={codeRef} value={code} inputMode="numeric" autoComplete="one-time-code" maxLength={6} aria-describedby="otp-help"
              onChange={(e) => { const v = e.target.value.replace(/\D/g, '').slice(0, 6); setCode(v); if (v.length === 6) void verify(v); }}
              className="absolute inset-0 h-full w-full opacity-0" disabled={busy} />
            <div aria-hidden className="pointer-events-none grid grid-cols-6 gap-2">
              {Array.from({ length: 6 }, (_, i) => (
                <span key={i} className={`num grid h-[60px] place-items-center rounded-[14px] border-2 bg-card text-[26px] font-bold ${i === code.length ? 'border-violet' : 'border-ink/10'}`}>{code[i] ?? ''}</span>
              ))}
            </div>
          </div>
          <p id="otp-help" className="text-[13px] text-slate">{busy ? 'Checking…' : 'The code works for 10 minutes.'}</p>
          <div className="flex flex-wrap justify-between gap-2 text-sm font-semibold">
            <button className="disabled:text-slate text-violet" disabled={wait > 0 || busy} onClick={() => void sendCode()}>{wait > 0 ? `Resend in 0:${String(wait).padStart(2, '0')}` : 'Resend code'}</button>
            <button className="text-violet" onClick={() => { setStep('email'); setErr(''); }}>Use a different email</button>
          </div>
        </div>
      )}

      {step === 'profile' && (
        <form onSubmit={saveProfile} className="pop flex flex-col gap-4">
          <h2 className="text-[26px] font-bold">Almost there</h2>
          <label className={label}>Username
            <input className="field font-normal" required value={username} onChange={(e) => setUsername(e.target.value)} placeholder="e.g. tay.collects" autoComplete="username" />
            <span className="text-xs font-medium text-slate">Shown in chat and when you win.</span>
          </label>
          <label className={label}>Date of birth
            <input className="field font-normal" type="date" required value={dob} onChange={(e) => setDob(e.target.value)} max={new Date().toISOString().slice(0, 10)} />
            <span className="text-xs font-medium text-slate">You must be 18 or older to bid or buy.</span>
          </label>
          <label className="flex cursor-pointer items-start gap-2.5 rounded-[14px] border border-ink/10 bg-card p-3 text-sm">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-violet" />
            <span>I agree to the <a className="font-semibold text-violet" href="/rules" target="_blank">bidding rules, terms and privacy policy</a>.</span>
          </label>
          <button className="btn gold h-[54px] text-base font-bold" disabled={busy || !agree}>{busy ? 'Saving…' : 'Continue'}</button>
        </form>
      )}

      {step === 'card' && (
        <div className="pop flex flex-col gap-3">
          <h2 className="text-[26px] font-bold">Add a card to bid</h2>
          <p className="-mt-1 text-sm text-slate">Nothing is charged now. You pay once, when the show ends, only for what you win.</p>
          <button className="btn gold h-[54px] text-base font-bold" disabled={busy} onClick={() => void addCard(false)}>{busy ? 'Opening…' : 'Add card'}</button>
          <TestCardHint busy={busy} onDecline={() => void addCard(true)} />
          <p className="flex items-center gap-2 text-xs font-semibold text-slate">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="text-teal" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg>
            Cards are saved by Stripe. We never see your card number.
          </p>
        </div>
      )}

      {err && <p role="alert" className="pop rounded-xl bg-lose-soft px-3 py-2 text-sm font-semibold text-lose">{err}</p>}
    </div>
  );
}

/** Only shown while Stripe keys are missing: lets testers try the declined-card path. */
function TestCardHint({ busy, onDecline }: { busy: boolean; onDecline: () => void }) {
  const [test, setTest] = useState(false);
  useEffect(() => { void fetch('/api/card/mode').then((r) => r.json()).then((j) => setTest(!!j.testMode)); }, []);
  if (!test) return null;
  return (
    <div className="rounded-xl border border-dashed border-violet/40 bg-card/60 p-3 text-xs text-slate">
      Test mode (no Stripe keys yet): “Add card” saves test Visa 4242.{' '}
      <button className="font-semibold text-violet underline" disabled={busy} onClick={onDecline}>Use a card that declines</button>
    </div>
  );
}
