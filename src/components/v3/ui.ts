/** Shared inline styles from the approved design, so every section matches the boards exactly. */
export const W: React.CSSProperties = { maxWidth: 1200, margin: '0 auto', paddingLeft: 20, paddingRight: 20 };
export const EYEBROW: React.CSSProperties = { fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 600, fontSize: 13, letterSpacing: '.14em', textTransform: 'uppercase', color: 'var(--teal)' };
export const H2: React.CSSProperties = { margin: 0, fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 700, fontSize: 'clamp(26px,2.6vw,34px)', textTransform: 'uppercase', letterSpacing: '.02em', lineHeight: 1, marginTop: 6 };
export const BTN: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontWeight: 700, fontSize: 13.5, borderRadius: 11, padding: '0 16px', height: 40, cursor: 'pointer', border: 0, whiteSpace: 'nowrap' };
export const GOLD_BTN: React.CSSProperties = { ...BTN, color: '#0A1030' };
export const GHOST_BTN: React.CSSProperties = { ...BTN, color: 'var(--ink)', background: 'var(--glass-bg)', border: '1px solid var(--line)', fontWeight: 600 };
export const usd0 = (c: number | null | undefined) => (c == null ? '' : `$${Math.round(c / 100).toLocaleString('en-US')}`);
