import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { io, type Socket } from 'socket.io-client';
import { cols } from '../src/lib/db';

/** Admin side, end to end, against a running server: pages, fee rule, chat moderation, bans, suspensions, exports. */
const BASE = process.env.E2E_URL || 'http://localhost:3000';
const LOG = process.env.E2E_LOG || '/tmp/nb.log';
const run = Date.now().toString(36);
let failures = 0;
const check = (cond: unknown, what: string) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${what}`); if (!cond) failures++; };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

class Person {
  cookie = ''; sock?: Socket;
  constructor(public email: string) {}
  async req(path: string, init: RequestInit = {}) {
    const r = await fetch(BASE + path, { ...init, headers: { ...(init.headers ?? {}), cookie: this.cookie }, redirect: 'manual' });
    const set = r.headers.get('set-cookie'); if (set) this.cookie = set.split(';')[0];
    return r;
  }
  async api(path: string, body?: unknown) { const r = await this.req(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body ?? {}) }); return { status: r.status, json: await r.json().catch(() => null) }; }
  async page(path: string) { const r = await this.req(path); return { status: r.status, html: await r.text(), location: r.headers.get('location') }; }
  async signIn(name?: string) {
    const mark = readFileSync(LOG, 'utf8').length;
    await this.api('/api/auth/code', { email: this.email });
    let code: string | undefined;
    for (let i = 0; i < 20 && !code; i++) { await sleep(150); code = /(\d{6})/.exec(readFileSync(LOG, 'utf8').slice(mark).split('\n').filter((l) => l.includes(`[email → ${this.email}]`)).at(-1) ?? '')?.[1]; }
    const v = await this.api('/api/auth/verify', { email: this.email, code });
    if (name) await this.api('/api/auth/profile', { username: `${name}_${run}`, dob: '1991-03-03', agree: true });
    return v.json;
  }
  join(showId: string) { return new Promise<void>((res) => { this.sock = io(BASE, { path: '/rt', transports: ['websocket'], extraHeaders: { cookie: this.cookie } }); this.sock.on('connect', () => this.sock!.emit('join', { showId }, () => res())); }); }
  emit(e: string, d: unknown) { return new Promise<{ ok: boolean; [k: string]: unknown }>((r) => this.sock!.emit(e, d, r)); }
}

async function main() {
  const c = await cols();
  const admin = new Person(process.env.SEED_ADMIN_EMAIL || 'admin@neptunebreaks.test');
  const host = new Person(process.env.SEED_HOST_EMAIL || 'host@neptunebreaks.test');
  const gus = new Person(`gus.${run}@example.com`);
  const hal = new Person(`hal.${run}@example.com`);
  await admin.signIn(); await host.signIn(); await gus.signIn('gus'); await hal.signIn('hal');

  check((await gus.page('/admin')).location === '/' || (await gus.page('/admin')).status === 307, 'non-admins are sent away from the admin panel');
  for (const p of ['/admin', '/admin/applications', '/admin/cases', '/admin/moderation', '/admin/orders', '/admin/users', '/admin/sellers', '/admin/rules', '/admin/money']) {
    check((await admin.page(p)).status === 200, `admin page ${p} opens`);
  }

  // Fee rule
  check((await gus.api('/api/admin/rules', { feePercent: 50, shippingCents: 0, newAccountLimitCents: 1000, antiSnipe: true, payoutHoldDays: 0 })).status === 403, 'only admins can change fees');
  check(!(await admin.api('/api/admin/rules', { feePercent: 99, shippingCents: 600, newAccountLimitCents: 50000, antiSnipe: true, payoutHoldDays: 3 })).json?.ok, 'a fee over 30% is refused');
  check((await admin.api('/api/admin/rules', { feePercent: 10, shippingCents: 600, newAccountLimitCents: 50000, antiSnipe: true, payoutHoldDays: 3 })).json?.ok, 'admin sets a 10% fee');
  const card = await c.listings.findOne({ status: 'active' });
  await gus.api('/api/card/test', { declines: false });
  await gus.api('/api/cart', { listingId: String(card!._id) });
  const bought = await gus.api('/api/checkout');
  const order = await c.orders.findOne({ number: bought.json?.orders?.[0] });
  const payout = await c.payouts.findOne({ orderId: order!._id });
  check(payout?.feeCents === Math.round(card!.priceCents * 0.1), `the new order uses the 10% fee ($${((payout?.feeCents ?? 0) / 100).toFixed(2)})`);
  await admin.api('/api/admin/rules', { feePercent: 0, shippingCents: 600, newAccountLimitCents: 50000, antiSnipe: true, payoutHoldDays: 3 });

  // Chat moderation
  const show = await c.shows.findOne({ slug: 'select-football-6-boxes' });
  const id = String(show!._id);
  await host.join(id); await gus.join(id); await hal.join(id);
  await host.emit('host:go-live', { showId: id });
  await hal.emit('chat', { showId: id, text: 'buy my cards cheaper at spam.example' });
  await sleep(300);
  const msg = await c.chat.findOne({ showId: show!._id, text: /spam\.example/ });
  check((await gus.emit('chat:report', { chatId: String(msg!._id) })).ok, 'a viewer reports a spam message');
  check((await admin.page('/admin/moderation')).html.includes('spam.example'), 'the report shows up for the admin');
  let removed = false;
  gus.sock!.on('chat:removed', () => { removed = true; });
  check((await admin.api(`/api/admin/moderation/${msg!._id}`, { action: 'remove_mute' })).json?.ok, 'admin removes it and mutes the writer');
  await sleep(300);
  check(removed, 'the message disappears for everyone in the room');
  check(!(await hal.emit('chat', { showId: id, text: 'hello again' })).ok, 'the muted person cannot chat');
  check((await hal.emit('bid', { itemId: '000000000000000000000000', kind: 'bid', amountCents: 100 })).message !== 'You can’t chat right now. You can still watch and bid.', 'but can still try to bid');
  await gus.emit('chat', { showId: id, text: 'nice break' });
  const gusMsg = await c.chat.findOne({ text: 'nice break' });
  check((await host.emit('host:chat:remove', { chatId: String(gusMsg!._id), mute: false })).ok, 'the host can remove a message from the console');
  check(!(await gus.emit('host:chat:remove', { chatId: String(gusMsg!._id), mute: false })).ok, 'viewers cannot remove messages');

  // Ban
  const halUser = await c.users.findOne({ email: hal.email });
  check((await admin.api(`/api/admin/users/${halUser!._id}`, { action: 'ban' })).json?.ok, 'admin bans a user');
  check((await hal.page('/account')).location?.includes('/join'), 'the banned user is signed out');
  const again = await hal.signIn();
  check(again?.ok === false, 'and cannot sign back in');
  await admin.api(`/api/admin/users/${halUser!._id}`, { action: 'unban' });

  // Suspend a seller
  const coast = await c.sellers.findOne({ slug: 'coastline-cards' });
  const before = await c.listings.countDocuments({ sellerId: coast!._id, status: 'active' });
  check((await admin.api(`/api/admin/sellers/${coast!._id}`, { action: 'suspend' })).json?.ok, 'admin suspends a seller');
  check((await c.listings.countDocuments({ sellerId: coast!._id, status: 'active' })) === 0 && before > 0, 'their cards leave the shop');
  await admin.api(`/api/admin/sellers/${coast!._id}`, { action: 'unsuspend' });

  // Exports
  const csv = await admin.req('/api/admin/export?type=orders');
  const text = await csv.text();
  check(csv.headers.get('content-type')?.includes('text/csv') && text.includes(order!.number), 'orders CSV downloads and includes the new order');
  check((await gus.req('/api/admin/export?type=orders')).status === 403, 'only admins can download it');

  await host.emit('host:end-show', { showId: id });
  for (const p of [host, gus, hal]) p.sock?.disconnect();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
