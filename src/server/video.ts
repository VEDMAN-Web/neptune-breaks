import type { Show, User } from '@/lib/db';

/**
 * Live video through Daily.co. The host sends camera and mic; viewers only receive.
 * Without DAILY_API_KEY the site works with a picture in place of video.
 */
export const videoEnabled = () => !!process.env.DAILY_API_KEY;
const API = 'https://api.daily.co/v1';
const headers = () => ({ Authorization: `Bearer ${process.env.DAILY_API_KEY}`, 'Content-Type': 'application/json' });
const roomName = (show: Show) => `nb-${String(show._id)}`;

async function ensureRoom(show: Show): Promise<string> {
  const name = roomName(show);
  const got = await fetch(`${API}/rooms/${name}`, { headers: headers() });
  if (got.ok) return (await got.json()).url as string;
  const made = await fetch(`${API}/rooms`, {
    method: 'POST', headers: headers(),
    // Private room: nobody gets in without a token from us. It expires a day after the show starts.
    body: JSON.stringify({ name, privacy: 'private', properties: { exp: Math.floor(show.startsAt.getTime() / 1000) + 36 * 3600, enable_chat: false, enable_prejoin_ui: false } }),
  });
  if (!made.ok) throw new Error(`Daily room: ${made.status}`);
  return (await made.json()).url as string;
}

/** A join pass for this show. Hosts can broadcast; everyone else can only watch. */
export async function videoPass(show: Show, user: User | null, isHost: boolean): Promise<{ url: string; token: string; host: boolean }> {
  const url = await ensureRoom(show);
  const props: Record<string, unknown> = {
    room_name: roomName(show),
    exp: Math.floor(Date.now() / 1000) + 6 * 3600,
    user_name: isHost ? `Host · ${user?.username ?? 'host'}` : (user?.username ?? 'viewer'),
    is_owner: isHost,
    start_video_off: !isHost,
    start_audio_off: !isHost,
  };
  // Viewers can't send video or sound, and don't appear in the room list (keeps big audiences fast).
  if (!isHost) props.permissions = { canSend: false, hasPresence: false };
  const r = await fetch(`${API}/meeting-tokens`, { method: 'POST', headers: headers(), body: JSON.stringify({ properties: props }) });
  if (!r.ok) throw new Error(`Daily token: ${r.status}`);
  return { url, token: (await r.json()).token as string, host: isHost };
}
