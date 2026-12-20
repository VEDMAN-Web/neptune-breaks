const PT = 'America/Los_Angeles';
export function showWhen(d: Date, status: string): string {
  if (status === 'live') return 'LIVE';
  if (status === 'ended') return 'ENDED';
  const day = d.toLocaleDateString('en-US', { weekday: 'short', timeZone: PT }).toUpperCase();
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: PT }).replace(':00', '');
  return `${day} · ${time}`;
}
export const fullWhen = (d: Date) => d.toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: PT }) + ' PT';
