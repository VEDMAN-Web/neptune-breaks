import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { io, type Socket } from 'socket.io-client';
import { cols } from '../src/lib/db';

/**
 * Full show, end to end, against a running server (npm run seed, then npm run dev with output in LOG):
 * sign in by email code → profile → test card → live auction with a max bid and a late bid →
 * a declined card → free giveaway + public check → end show → one charge per buyer → retry after a card change.
 */
const BASE = process.env.E2E_URL || 'http://localhost:3000';
const LOG = process.env.E2E_LOG || '/tmp/nb.log';
const HOST = process.env.SEED_HOST_EMAIL || 'host@neptunebreaks.test';
const run = Date.now().toString(36);

let failures = 0;
const check = (cond: unknown, what: string) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${what}`); if (!cond) failures++; };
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

type Ack = { ok: boolean; message?: string; code?: string; [k: string]: unknown };

class Person {
  cookie = '';
  sock!: Socket;
  events: Array<[string, unknown]> = [];
  constructor(public email: string) {}

  async api(path: string, body?: unknown, method = 'POST') {
    const r = await fetch(BASE + path, { method, headers: { 'Content-Type': 'application/json', cookie: this.cookie }, body: body ? JSON.stringify(body) : undefined, redirect: 'manual' });
    const set = r.headers.get('set-cookie');
    if (set) this.cookie = set.split(';')[0];
    return { status: r.status, json: await r.json().catch(() => null), text: r.headers.get('content-type')?.includes('html') ? '' : '' };
  }

  async page(path: string) {
    const r = await fetch(BASE + path, { headers: { cookie: this.cookie }, redirect: 'manual' });
    return { status: r.status, html: await r.text() };
  }

  async signIn() {
    const mark = logMark();
    const sent = await this.api('/api/auth/code', { email: this.email });
    if (!sent.json?.ok) throw new Error(`code: ${sent.json?.message}`);
    const code = await codeFromLog(this.email, mark);
    if (!code) throw new Error('no code in the log');
    const bad = await this.api('/api/auth/verify', { email: this.email, code: code === '000000' ? '111111' : '000000' });
    const v = await this.api('/api/auth/verify', { email: this.email, code });
    if (!v.json?.ok) throw new Error(`verify: ${v.json?.message}`);
    return { wrongCodeRejected: !bad.json?.ok, ...v.json };
  }

  connect(showId: string) {
    return new Promise<Ack>((resolve) => {
      this.sock = io(BASE, { path: '/rt', transports: ['websocket'], extraHeaders: { cookie: this.cookie } });
      this.sock.onAny((e, d) => this.events.push([e, d]));
      this.sock.on('connect', () => this.sock.emit('join', { showId }, resolve));
    });
  }

  emit(event: string, data: Record<string, unknown>) {
    return new Promise<Ack>((resolve) => this.sock.emit(event, data, resolve));
  }
}

async function main() {
  const shows = await (await fetch(BASE + '/')).text();
  check(shows.includes('Live &amp; up next') || shows.includes('Live & up next'), 'home page renders the show rail');

  const host = new Person(HOST);
  await host.signIn();
  const ann = new Person(`ann.${run}@example.com`);
  const ben = new Person(`ben.${run}@example.com`);
  const cat = new Person(`cat.${run}@example.com`);

  const a = await ann.signIn();
  check(a.wrongCodeRejected, 'a wrong code is rejected');
  check(a.isNew && !a.profileDone, 'new account needs a profile');
  const minor = await ann.api('/api/auth/profile', { username: `ann_${run}`, dob: '2015-01-01', agree: true });
  check(!minor.json?.ok, 'under-18 is refused');
  for (const [p, name] of [[ann, 'ann'], [ben, 'ben'], [cat, 'cat']] as const) {
    if (p !== ann) await p.signIn();
    const r = await p.api('/api/auth/profile', { username: `${name}_${run}`, dob: '1995-05-05', agree: true });
    check(r.json?.ok, `${name} profile saved`);
  }

  // Find the seeded live-tonight show.
  const c = await cols();
  const seeded = await c.shows.findOne({ slug: 'prizm-hobby-break-3' });
  check((await host.page('/show/prizm-hobby-break-3')).html.includes('Pick your team'), 'show page renders the team picker');
  const hostJoin = await host.connect(String(seeded?._id));
  const snap = (hostJoin as { snapshot?: { show: { id: string; canHost: boolean } } }).snapshot;
  check(snap?.show.canHost, 'host can run the show');
  const id = snap!.show.id;

  await ann.connect(id); await ben.connect(id); await cat.connect(id);

  // Bidding before a card → asked for a card.
  const noCard = await ann.emit('bid', { itemId: '000000000000000000000000', kind: 'bid', amountCents: 100 });
  check(noCard.code === 'card', 'first bid asks for a card');
  await ann.api('/api/card/test', { declines: false });
  await ben.api('/api/card/test', { declines: false });
  await cat.api('/api/card/test', { declines: true }); // Cat's card will be declined

  check((await host.emit('host:go-live', { showId: id })).ok, 'host goes live');
  check((await ann.emit('host:go-live', { showId: id })).ok === false, 'a buyer cannot use host controls');

  // Spot 1: Dallas. Ann sets a $40 max, Ben bids up, Ben bids in the last seconds → clock resets.
  const s1 = await host.emit('host:start', { showId: id, spotKey: 'DAL', startCents: 500, seconds: 7 });
  check(s1.ok, 'Dallas auction starts');
  const dal = String(s1.itemId);
  check((await ann.emit('bid', { itemId: dal, kind: 'max', amountCents: 4_000 })).ok, 'Ann sets a $40 max');
  const b1 = await ben.emit('bid', { itemId: dal, kind: 'bid', amountCents: 1_000 });
  check(b1.ok && b1.autoOutbid === true, 'Ann’s hidden max defends against Ben');
  const low = await ben.emit('bid', { itemId: dal, kind: 'bid', amountCents: 100 });
  check(!low.ok && low.code === 'too_low', 'a bid below the next step is refused');
  check((await ann.emit('bid', { itemId: dal, kind: 'bid', amountCents: 9_999 })).code === 'already_winning', 'the leader cannot bid against herself');
  await sleep(4_500);
  const late = await ben.emit('bid', { itemId: dal, kind: 'bid', amountCents: 4_500 });
  check(late.ok && late.youLead === true, 'Ben bids $45 late and takes the lead');
  await sleep(300);
  check(ann.events.some(([e]) => e === 'outbid'), 'Ann gets an outbid alert');
  check(ben.events.some(([e]) => e === 'extended') || host.events.some(([e]) => e === 'extended'), 'late bid resets the clock to 5 seconds');
  await sleep(6_000);
  check(ben.events.some(([e, d]) => e === 'won' && (d as { cents: number }).cents === 4_500), 'Ben wins Dallas at $45');

  // Spot 2: Chicago, won by Cat (her card will decline).
  const s2 = await host.emit('host:start', { showId: id, spotKey: 'CHI', startCents: 300, seconds: 3 });
  check((await cat.emit('bid', { itemId: String(s2.itemId), kind: 'bid', amountCents: 300 })).ok, 'Cat bids on Chicago');
  await sleep(5_800); // a bid in the last 5 seconds resets the clock to 5
  check(cat.events.some(([e]) => e === 'won'), 'Cat wins Chicago');
  check((await host.emit('host:start', { showId: id, spotKey: 'DAL', seconds: 3 })).ok === false, 'a sold spot cannot be sold twice');

  // New-account limit: $500 in wins + live bids.
  const s3 = await host.emit('host:start', { showId: id, spotKey: 'KC', startCents: 100, seconds: 4 });
  const big = await ann.emit('bid', { itemId: String(s3.itemId), kind: 'bid', amountCents: 60_000 });
  check(!big.ok && big.code === 'limit', 'a new account cannot bid past the $500 limit');
  check((await ann.emit('bid', { itemId: String(s3.itemId), kind: 'bid', amountCents: 2_000 })).ok, 'Ann bids $20 on Kansas City');
  await sleep(5_800);

  // Chat
  check((await ben.emit('chat', { showId: id, text: 'come on Dallas' })).ok, 'buyers can chat');
  check((await ben.emit('chat', { showId: id, text: 'again' })).ok === false, 'chat slow mode works');

  // Free giveaway
  const gw = await host.emit('host:giveaway:open', { showId: id, prize: '1 pack of Prizm' });
  for (const p of [ann, ben, cat]) await p.emit('giveaway:enter', { giveawayId: String(gw.giveawayId) });
  const drawn = await host.emit('host:giveaway:draw', { giveawayId: String(gw.giveawayId) });
  check(drawn.ok, `giveaway drawn (winner ${drawn.winnerName})`);
  const proof = await ann.page(`/fair/${gw.giveawayId}`);
  check(proof.html.includes('Checked: the draw is fair'), 'the public check page confirms the draw');

  // End of show: one charge per buyer.
  const end = await host.emit('host:end-show', { showId: id });
  check(end.ok && end.orders === 3 && end.paid === 2, `show ends: ${end.paid}/${end.orders} buyers charged (Cat declined)`);
  const again = await host.emit('host:end-show', { showId: id });
  check(!again.ok || again.orders === 0, 'ending again charges nobody twice');

  const benWins = await ben.page('/wins');
  check(benWins.html.includes('$51') && benWins.html.includes('Paid'), 'Ben sees one paid order: $45 + $6 shipping');
  const catWins = await cat.page('/wins');
  check(catWins.html.includes('Your card was declined'), 'Cat sees the declined card and 24-hour deadline');
  const catUser = await c.users.findOne({ email: cat.email });
  const orderId = String((await c.orders.findOne({ buyerId: catUser!._id, showId: seeded!._id }))?._id);
  check(catWins.html.includes('Pay $9.00'), 'retry button shows the total ($3 + $6 shipping)');
  const failRetry = await cat.api(`/api/orders/${orderId}/retry`);
  check(!failRetry.json?.ok, 'retry with the same bad card fails');
  await cat.api('/api/card/test', { declines: false });
  const okRetry = await cat.api(`/api/orders/${orderId}/retry`);
  check(okRetry.json?.ok, 'after changing card, Cat pays');

  for (const p of [host, ann, ben, cat]) p.sock.disconnect();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
}

main().catch((e) => { console.error(e); process.exit(1); });
