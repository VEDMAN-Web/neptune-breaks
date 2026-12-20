/** Seconds as m:ss, e.g. 75 → 1:15. */
export const clock = (secs: number) => `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
