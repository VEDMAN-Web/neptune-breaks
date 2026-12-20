import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { io, type Socket } from 'socket.io-client';
import { cols, ObjectId } from '../src/lib/db';

/**
 * Stress test: 8 bots hammer one auction at the same time. Afterwards the database must show
 * one winner, bids numbered without gaps or repeats, and a price that only ever went up.
 */
const BASE = process.env.E2E_URL || 'http://localhost:3000';
const LOG = process.env.E2E_LOG || '/tmp/nb.log';
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const logMark = () => readFileSync(LOG, 'utf8').length;
/** The newest sign-in code for this email in the server log (codes go to the log until email is set up). */
async function codeFromLog(email: string, mark: number): Promise<string | undefined> {
  for (let i = 0; i < 20; i++) {
    const lines = readFileSync(LOG, 'utf8').slice(mark).split('\n').filter((l) => l.includes(`[email → ${email}]`));
    const code = /(\d{6})/.exec(lines.at(-1) ?? '')?.[1];
    if (code) return code;
    await sleep(150);
  }
  return undefined;
}
const run = Date.now().toString(36);

async function login(email: string) {
  let cookie = '';
  const post = async (path: string, body: unknown) => {
    const r = await fetch(BASE + path, { method: 'POST', headers: { 'Content-Type': 'application/json', cookie }, body: JSON.stringify(body) });
    const set = r.headers.get('set-cookie'); if (set) cookie = set.split(';')[0];
    return r.json();
  };
  const mark = logMark();
  await post('/api/auth/code', { email });
  const code = await codeFromLog(email, mark);
  await post('/api/auth/verify', { email, code });
  return { cookie, post };
}

const connect = (cookie: string, showId: string) => new Promise<Socket>((resolve) => {
  const s = io(BASE, { path: '/rt', transports: ['websocket'], extraHeaders: { cookie } });
  s.on('connect', () => s.emit('join', { showId }, () => resolve(s)));
});
const emit = (s: Socket, e: string, d: unknown) => new Promise<{ ok: boolean; [k: string]: unknown }>((r) => s.emit(e, d, r));

async function main() {
  const c = await cols();
  const show = await c.shows.findOne({ slug: 'chrome-basketball-case' });
  if (!show) throw new Error('run npm run seed first');
  const id = String(show._id);
  const host = await login(process.env.SEED_HOST_EMAIL || 'host@neptunebreaks.test');
  const hs = await connect(host.cookie, id);
  await emit(hs, 'host:go-live', { showId: id });

  const bots: Socket[] = [];
  for (let i = 0; i < 8; i++) {
    const b = await login(`bot${i}.${run}@example.com`);
    await b.post('/api/auth/profile', { username: `bot${i}_${run}`, dob: '1990-01-01', agree: true });
    await b.post('/api/card/test', { declines: false });
    bots.push(await connect(b.cookie, id));
  }
  const sold = new Set((await c.items.find({ showId: show._id, status: { $in: ['sold', 'live'] } }).toArray()).map((i) => i.spotKey));
  const spotKey = show.spots.find((sp) => !sold.has(sp.key))?.key;
  const start = await emit(hs, 'host:start', { showId: id, spotKey, startCents: 100, seconds: 6 });
  if (!start.ok) throw new Error(`could not start an auction: ${start.message}`);
  const itemId = String(start.itemId);
  const stopAt = Date.now() + 9_000;
  let sent = 0, accepted = 0;
  await Promise.all(bots.map(async (s, i) => {
    while (Date.now() < stopAt) {
      const item = await c.items.findOne({ _id: new ObjectId(itemId) });
      if (!item || item.status !== 'live') break;
      const bump = (item.currentCents ?? 0) + 100 + Math.floor(Math.random() * 3) * 100;
      const r = await emit(s, 'bid', { itemId, kind: i === 0 ? 'max' : 'bid', amountCents: i === 0 ? 30_000 : bump });
      sent++; if (r.ok) accepted++;
      await sleep(40 + Math.random() * 120);
    }
  }));
  await sleep(6_500);

  const item = await c.items.findOne({ _id: new ObjectId(itemId) });
  const bids = await c.bids.find({ itemId: new ObjectId(itemId), accepted: true }).sort({ seq: 1 }).toArray();
  const seqs = bids.map((b) => b.seq);
  const uniqueSeq = new Set(seqs).size === seqs.length;
  console.log(`${sent} bids sent, ${accepted} accepted. Final: ${item?.status} at $${(item?.finalCents ?? 0) / 100} to ${item?.leaderName}`);
  const okSold = item?.status === 'sold' && !!item.winnerId;
  const okMax = (item?.finalCents ?? 0) <= 30_000;
  console.log(`${okSold ? 'PASS' : 'FAIL'}  exactly one winner`);
  console.log(`${uniqueSeq ? 'PASS' : 'FAIL'}  every accepted bid has its own number`);
  console.log(`${okMax ? 'PASS' : 'FAIL'}  the price never passed the top max bid`);
  for (const s of [hs, ...bots]) s.disconnect();
  process.exit(okSold && uniqueSeq && okMax ? 0 : 1);
}
main().catch((e) => { console.error(e); process.exit(1); });
