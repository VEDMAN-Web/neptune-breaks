import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { cols } from '../src/lib/db';
import { runJobs } from '../src/server/jobs';

/**
 * Seller side, end to end, against a running server (npm run seed, then npm run dev with output in LOG):
 * apply → admin approves → upload photos → list a card → price drop alert → plan a show →
 * a buyer pays → ship with tracking → buyer confirms delivery → problem report holds the money →
 * partial refund → payout sent.
 */
const BASE = process.env.E2E_URL || 'http://localhost:3000';
const LOG = process.env.E2E_LOG || '/tmp/nb.log';
const run = Date.now().toString(36);
let failures = 0;
const check = (cond: unknown, what: string) => { console.log(`${cond ? 'PASS' : 'FAIL'}  ${what}`); if (!cond) failures++; };
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const logMark = () => readFileSync(LOG, 'utf8').length;

class Person {
  cookie = '';
  constructor(public email: string) {}
  async req(path: string, init: RequestInit = {}) {
    const r = await fetch(BASE + path, { ...init, headers: { ...(init.headers ?? {}), cookie: this.cookie }, redirect: 'manual' });
    const set = r.headers.get('set-cookie'); if (set) this.cookie = set.split(';')[0];
    return r;
  }
  async api(path: string, body?: unknown, method = 'POST') {
    const r = await this.req(path, { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: r.status, json: await r.json().catch(() => null) };
  }
  async page(path: string) { const r = await this.req(path); return { status: r.status, html: await r.text(), location: r.headers.get('location') }; }
  async signIn(name?: string) {
    const mark = logMark();
    await this.api('/api/auth/code', { email: this.email });
    let code: string | undefined;
    for (let i = 0; i < 20 && !code; i++) { await sleep(150); code = /(\d{6})/.exec(readFileSync(LOG, 'utf8').slice(mark).split('\n').filter((l) => l.includes(`[email → ${this.email}]`)).at(-1) ?? '')?.[1]; }
    await this.api('/api/auth/verify', { email: this.email, code });
    if (name) await this.api('/api/auth/profile', { username: `${name}_${run}`, dob: '1990-02-02', agree: true });
  }
}

async function main() {
  const c = await cols();
  const admin = new Person(process.env.SEED_ADMIN_EMAIL || 'admin@neptunebreaks.test');
  const dana = new Person(`dana.${run}@example.com`);
  const eve = new Person(`eve.${run}@example.com`);
  const fox = new Person(`fox.${run}@example.com`);
  await admin.signIn(); await dana.signIn('dana'); await eve.signIn('eve'); await fox.signIn('fox');

  // Apply and get approved
  check((await dana.page('/studio')).location?.includes('/sell'), 'non-sellers are sent from the studio to the sell page');
  const bad = await dana.api('/api/sell/apply', { businessName: 'D', city: 'X', bio: 'short', links: '', experience: '', agree: true });
  check(!bad.json?.ok, 'an incomplete application is refused');
  check((await dana.api('/api/sell/apply', { businessName: `Dana Cards ${run}`, city: 'Austin, TX', bio: 'Graded rookies and team breaks.', links: '', experience: '3 years', agree: true })).json?.ok, 'Dana sends an application');
  check((await dana.page('/sell')).html.includes('Application sent'), 'Dana sees it is under review');
  const app = await c.applications.findOne({ businessName: `Dana Cards ${run}` });
  check((await dana.api(`/api/admin/applications/${app!._id}`, { decision: 'approve' })).status === 403, 'only admins can approve');
  const approved = await admin.api(`/api/admin/applications/${app!._id}`, { decision: 'approve' });
  check(approved.json?.ok, 'admin approves Dana');
  await fox.api('/api/sell/apply', { businessName: `Fox Breaks ${run}`, city: 'Reno, NV', bio: 'Football team breaks every week.', links: '', experience: '', agree: true });
  const foxApp = await c.applications.findOne({ businessName: `Fox Breaks ${run}` });
  check((await admin.api(`/api/admin/applications/${foxApp!._id}`, { decision: 'reject', note: 'Please add a link to past breaks' })).json?.ok, 'admin can turn an application down with a note');
  const studio = await dana.page('/studio');
  check(studio.status === 200 && studio.html.includes('SELLER STUDIO'), 'Dana opens her seller studio');

  // Upload photos and list a card
  const fd = new FormData();
  fd.append('file', new Blob([readFileSync('public/img/cards/2023-aurora-jalen-calloway-psa-10-front.webp')], { type: 'image/webp' }), 'front.webp');
  fd.append('file', new Blob([readFileSync('public/img/cards/2023-aurora-jalen-calloway-psa-10-back.webp')], { type: 'image/webp' }), 'back.webp');
  const up = await (await dana.req('/api/uploads', { method: 'POST', body: fd })).json();
  check(up.ok && up.urls.length === 2, 'Dana uploads 2 photos');
  const pic = await fetch(BASE + up.urls[0]);
  check(pic.status === 200 && pic.headers.get('content-type') === 'image/webp', 'uploaded photos are served');
  const fdBad = new FormData(); fdBad.append('file', new Blob(['not an image']), 'x.jpg');
  check(!(await (await dana.req('/api/uploads', { method: 'POST', body: fdBad })).json()).ok, 'a file that is not a photo is refused');
  const listing = { player: 'Sam Rivera', year: 2025, set: 'Halo', extra: 'Silver RC', sport: 'Basketball', grade: 'PSA 10', priceCents: 12_000, description: 'Sharp corners.', photos: up.urls, status: 'active' };
  check(!(await dana.api('/api/studio/listings', { ...listing, photos: ['https://evil.example/x.jpg'] })).json?.ok, 'outside photo links are refused');
  const made = await dana.api('/api/studio/listings', listing);
  check(made.json?.ok, 'Dana lists a card');
  check((await eve.page('/shop?q=Rivera')).html.includes('Sam Rivera'), 'the card shows up in the shop');
  await eve.api(`/api/watch/${made.json.id}`);
  check((await dana.api(`/api/studio/listings/${made.json.id}`, { ...listing, priceCents: 10_000 }, 'PATCH')).json?.ok, 'Dana lowers the price');
  await sleep(300);
  const eveUser = await c.users.findOne({ email: eve.email });
  check(await c.notices.findOne({ userId: eveUser!._id, kind: 'price_drop' }), 'Eve gets a price-drop alert');
  check((await eve.api(`/api/studio/listings/${made.json.id}`, listing, 'PATCH')).json?.ok === false, 'other people cannot edit Dana’s card');

  // Plan a show
  const startsAt = new Date(Date.now() + 3 * 86_400_000).toISOString();
  const show = await dana.api('/api/studio/shows', { title: 'Halo Basketball team break', format: 'team', startsAt, boxNote: '12 packs', preset: 'basketball', customSpots: '', cover: '/img/shows/chrome-basketball-case.webp' });
  check(show.json?.ok, 'Dana schedules a basketball team break');
  const sp = await eve.page(`/show/${show.json.slug}`);
  check(sp.html.includes('Golden State') && sp.html.includes('chrome-basketball-case.webp'), 'the show page lists 30 teams and the cover photo');
  check(!(await dana.api('/api/studio/shows', { title: 'Bad', format: 'team', startsAt, boxNote: '', preset: 'custom', customSpots: '', cover: null })).json?.ok, 'a team break with no spots is refused');

  // Eve buys, Dana ships, Eve confirms
  await eve.api('/api/card/test', { declines: false });
  await eve.api('/api/cart', { listingId: made.json.id });
  const bought = await eve.api('/api/checkout');
  check(bought.json?.ok, 'Eve buys the card');
  const order = await c.orders.findOne({ number: bought.json.orders[0] });
  const payout = await c.payouts.findOne({ orderId: order!._id });
  check(payout?.status === 'waiting' && payout.grossCents === 10_600, 'a payout is recorded: $100 + $6 shipping, waiting for delivery');
  check((await dana.page('/studio/orders')).html.includes(order!.number), 'the order is in Dana’s “to ship” list');
  check(!(await dana.api(`/api/studio/orders/${order!._id}`, { action: 'ship', carrier: 'USPS', number: '12' })).json?.ok, 'a bad tracking number is refused');
  check((await dana.api(`/api/studio/orders/${order!._id}`, { action: 'pack' })).json?.ok, 'Dana marks it packed');
  check((await dana.api(`/api/studio/orders/${order!._id}`, { action: 'ship', carrier: 'USPS', number: '9400 1000 0000 0000 0000 00' })).json?.ok, 'Dana adds tracking and ships');
  await sleep(300);
  check(await c.notices.findOne({ userId: eveUser!._id, kind: 'shipped' }), 'Eve is told it shipped');
  check((await eve.page(`/orders/${order!.number}`)).html.includes('I got my box'), 'Eve sees tracking and “I got my box”');
  check((await eve.api(`/api/orders/${order!.number}/received`)).json?.ok, 'Eve confirms delivery');
  const eveAfter = await c.users.findOne({ _id: eveUser!._id });
  check(eveAfter?.spendLimitCents === null, 'Eve’s new-account limit is lifted after her first delivery');
  const ready = await c.payouts.findOne({ orderId: order!._id });
  check(ready?.status === 'ready' && !!ready.availableAt, 'the payout is scheduled after delivery');

  // Problem report holds the money; a partial refund; then payout
  check((await eve.api(`/api/orders/${order!.number}/case`, { reason: 'damaged', text: 'Small ding on the slab.' })).json?.ok, 'Eve reports a problem');
  await runJobs(new Date(Date.now() + 30 * 86_400_000));
  check((await c.payouts.findOne({ orderId: order!._id }))?.status === 'ready', 'money is held while the problem is open');
  const kase = await c.cases.findOne({ orderId: order!._id });
  check((await dana.api(`/api/studio/cases/${kase!._id}`, { action: 'reply', text: 'Sorry about that! Refunding $5.' })).json?.ok, 'Dana replies');
  check((await dana.api(`/api/studio/cases/${kase!._id}`, { action: 'refund', text: '', amountCents: 500 })).json?.ok, 'Dana refunds $5');
  await runJobs(new Date(Date.now() + 30 * 86_400_000));
  const paid = await c.payouts.findOne({ orderId: order!._id });
  check(paid?.status === 'paid' && paid.refundCents === 500, `payout sent: $${((paid!.netCents - paid!.refundCents) / 100).toFixed(2)} after the refund`);
  check((await dana.page('/studio/payouts')).html.includes(order!.number), 'Dana sees it under Payouts');
  for (const p of ['/studio/shows', '/studio/listings', '/studio/cases', '/studio/settings', '/studio/shows/new', '/studio/listings/new']) {
    check((await dana.page(p)).status === 200, `studio page ${p} opens`);
  }

  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
