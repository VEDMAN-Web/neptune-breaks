const p = (n: number) => String(n).padStart(2, '0');
/** "Starts in 2d 20h" or "Starts in 01:14:33". Shared by the server render and the live countdown. */
export function startsIn(at: number, now: number) {
  const s = Math.max(0, Math.floor((at - now) / 1000));
  if (s === 0) return 'Starting soon';
  return s >= 86400 ? `Starts in ${Math.floor(s / 86400)}d ${Math.floor((s % 86400) / 3600)}h` : `Starts in ${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
}
