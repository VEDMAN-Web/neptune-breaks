'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Icon } from '../Icon';

const pad = (n: number) => String(n).padStart(2, '0');

/** Days / hours / minutes / seconds boxes, as in the design. */
export function CountBoxes({ at }: { at: number }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => { if (!document.hidden) setNow(Date.now()); }, 1000); return () => clearInterval(t); }, []);
  const left = Math.max(0, Math.floor((at - (now ?? at)) / 1000));
  const parts: [number, string][] = [[Math.floor(left / 86400), 'DAYS'], [Math.floor((left % 86400) / 3600), 'HRS'], [Math.floor((left % 3600) / 60), 'MIN'], [left % 60, 'SEC']];
  return (
    <div style={{ display: 'flex', gap: 8 }} role="timer" aria-label="Time until the show starts">
      {parts.map(([v, l]) => (
        <div key={l} className="countBox" style={{ width: 64, padding: '8px 0', borderRadius: 12, textAlign: 'center', background: 'var(--soft)', border: '1px solid var(--line)' }}>
          <div className="bc goldtext" style={{ fontSize: 30, lineHeight: 1 }} suppressHydrationWarning>{now == null ? '--' : pad(v)}</div>
          <div style={{ fontSize: 10, letterSpacing: '.1em', color: 'var(--muted)' }}>{l}</div>
        </div>
      ))}
    </div>
  );
}

export function RemindBig({ showId, on: initial, returnTo }: { showId: string; on: boolean; returnTo: string }) {
  const [on, setOn] = useState(initial);
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  return (
    <button type="button" disabled={busy} aria-pressed={on} className={`btn${on ? '' : ' gold'}`} onClick={async () => {
      setBusy(true);
      const r = await fetch(`/api/shows/${showId}/remind`, { method: 'POST' });
      setBusy(false);
      if (r.status === 401) return router.push(`/join?next=${encodeURIComponent(returnTo)}`);
      const j = await r.json().catch(() => ({})); if (j.ok) { setOn(j.reminding); router.refresh(); }
    }} style={{ display: 'inline-flex', alignItems: 'center', gap: 8, height: 44, padding: '0 18px', borderRadius: 11, fontWeight: 700, fontSize: 13.5, cursor: 'pointer', ...(on ? { background: 'rgba(var(--teal-rgb),.14)', border: '1px solid var(--teal)', color: 'var(--teal)' } : { border: 0, color: '#0A1030' }) }}>
      <Icon name={on ? 'check' : 'bell'} size={15} /><span>{on ? 'Reminder set' : 'Remind me'}</span>
    </button>
  );
}

export function CopyLink({ path }: { path: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className="btn" onClick={async () => {
      const url = location.origin + path;
      try { if (navigator.share && matchMedia('(pointer: coarse)').matches) await navigator.share({ url }); else { await navigator.clipboard.writeText(url); setDone(true); setTimeout(() => setDone(false), 2000); } } catch { /* cancelled */ }
    }} style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontWeight: 600, fontSize: 13.5, borderRadius: 11, padding: '0 16px', height: 44, cursor: 'pointer', border: '1px solid var(--line)', whiteSpace: 'nowrap', color: 'var(--ink)', background: 'var(--glass-bg)' }}>{done ? 'Link copied' : 'Copy link'}</button>
  );
}

type Team = { key: string; name: string; color: string; sold: boolean };

/** Spots / What's in the box / Rules tabs, the team grid with stars, and the "Your teams" side card. */
export function ShowTabs({ showId, teams, initial, boxNote, boxStats, rules, priceHint, liveHref, returnTo }: {
  showId: string; teams: Team[]; initial: string[]; boxNote: string; boxStats: { v: string; l: string }[]; rules: string[]; priceHint: string | null; liveHref: string; returnTo: string;
}) {
  const [tab, setTab] = useState(0);
  const [stars, setStars] = useState(initial);
  const router = useRouter();
  async function star(key: string) {
    const prev = stars;
    setStars(stars.includes(key) ? stars.filter((k) => k !== key) : [...stars, key]);
    const r = await fetch(`/api/shows/${showId}/star`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key }) });
    if (r.status === 401) { setStars(prev); return router.push(`/join?next=${encodeURIComponent(returnTo)}`); }
    const j = await r.json().catch(() => ({})); if (j.ok) setStars(j.stars); else setStars(prev);
  }
  const labels = [teams.length ? `Spots (${teams.length})` : 'Cards', "What's in the box", 'Rules'];
  const starred = teams.filter((t) => stars.includes(t.key));
  return (
    <>
      <div role="tablist" aria-label="Show details" style={{ display: 'flex', gap: 22, borderBottom: '1px solid var(--line)', overflowX: 'auto' }}>
        {labels.map((l, i) => <button key={l} type="button" role="tab" aria-selected={tab === i} className={`tab${tab === i ? ' on' : ''}`} onClick={() => setTab(i)} style={{ whiteSpace: 'nowrap' }}>{l}</button>)}
      </div>
      <div className="showGrid" style={{ marginTop: 18, display: 'grid', gridTemplateColumns: '1fr 340px', gap: 24, alignItems: 'start' }}>
        <div role="tabpanel">
          {tab === 0 && (teams.length ? (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 16, flexWrap: 'wrap' }}><b style={{ fontSize: 15 }}>Pick your team</b><span style={{ fontSize: 12.5, color: 'var(--muted)' }}>Star your teams and we ping you the moment they hit the block</span></div>
              <div className="rvs in teamGrid" style={{ marginTop: 12, display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 10 }}>
                {teams.map((t) => {
                  const on = stars.includes(t.key);
                  return (
                    <button key={t.key} type="button" onClick={() => star(t.key)} disabled={t.sold} aria-pressed={on} className="glass card" style={{ borderRadius: 12, padding: '10px 12px', minHeight: 56, lineHeight: 1.3, display: 'flex', alignItems: 'center', gap: 10, cursor: t.sold ? 'default' : 'pointer', textAlign: 'left', color: 'var(--ink)', opacity: t.sold ? 0.55 : 1, ...(on ? { borderColor: '#E8C766' } : {}) }}>
                      <span className="bc" style={{ minWidth: 34, height: 34, borderRadius: 9, display: 'grid', placeItems: 'center', color: '#fff', fontSize: 13, flex: 'none', background: t.color }}>{t.key}</span>
                      <span style={{ flex: 1, minWidth: 0 }}><b style={{ display: 'block', fontSize: 12.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.name}</b><span style={{ fontSize: 11, color: 'var(--muted)' }}>{t.sold ? 'Sold' : on ? 'Starred' : 'Opens live'}</span></span>
                      <span style={{ transition: 'all .3s', color: on ? '#E8C766' : 'var(--muted)', transform: on ? 'scale(1.15)' : undefined }}>
                        <svg width="15" height="15" viewBox="0 0 24 24" fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" /></svg>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : <div className="glass pop" style={{ borderRadius: 16, padding: 18, color: 'var(--muted)' }}>This is a singles show. Cards are auctioned live, one at a time.</div>)}
          {tab === 1 && (
            <div className="glass pop" style={{ borderRadius: 16, padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="boxStats" style={{ display: 'grid', gridTemplateColumns: `repeat(${boxStats.length},1fr)`, gap: 14 }}>
                {boxStats.map((b) => <div key={b.l}><div className="bc goldtext" style={{ fontSize: 34 }}>{b.v}</div>{b.l}</div>)}
              </div>
              {boxNote && <p className="desc" style={{ margin: 0, color: 'var(--muted)' }}>{boxNote}</p>}
            </div>
          )}
          {tab === 2 && (
            <div className="glass pop" style={{ borderRadius: 16, padding: 18, color: 'var(--muted)', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {rules.map((r) => <span key={r}>{r}</span>)}
              <Link href="/rules" className="lnk" style={{ fontSize: 13 }}>Full bidding rules →</Link>
            </div>
          )}
        </div>
        <aside className="glass showAside" style={{ position: 'sticky', top: 76, borderRadius: 16, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <b>Your teams</b>
          {starred.map((t) => (
            <div key={t.key} className="slideIn" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
              <span className="bc" style={{ width: 26, height: 26, borderRadius: 7, display: 'grid', placeItems: 'center', color: '#fff', fontSize: 11, background: t.color }}>{t.key}</span>{t.name}
            </div>
          ))}
          {starred.length === 0 && <span style={{ fontSize: 12.5, color: 'var(--muted)' }}>{teams.length ? 'Star a team and we ping you when it is on the block.' : 'You will see the cards as they go up.'}</span>}
          <div style={{ height: 1, background: 'var(--line)' }} />
          <span className="desc" style={{ fontSize: 12.5, color: 'var(--muted)' }}>{priceHint ? <>Spots usually sell between <b style={{ color: 'var(--ink)' }}>{priceHint}</b>. </> : null}You pay only for the teams you win.</span>
          <Link href={liveHref} className="btn gold" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontWeight: 700, fontSize: 13.5, borderRadius: 11, padding: '0 16px', height: 40, whiteSpace: 'nowrap', color: '#0A1030' }}>Open the live room</Link>
        </aside>
      </div>
    </>
  );
}
