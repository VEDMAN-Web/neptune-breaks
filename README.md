# Neptune Breaks

Live card breaks: watch free, bid in one tap, pay once when the show ends, every win ships in one box.

Stack: Next.js 15 + a Node server (`server.ts`) with Socket.IO for live auctions, MongoDB, Stripe. Deploys to DigitalOcean.

## Run it locally

```bash
npm install
cp .env.example .env          # defaults work with a local MongoDB
npm run seed                  # Neptune Breaks seller, host login, 4 shows
npm run dev                   # http://localhost:3000
```

- Sign-in codes are printed in the server log until an email key (`RESEND_API_KEY`) is set.
- Host login: `host@neptunebreaks.test`. Open the host console at `/host/prizm-hobby-break-3`.
- Without Stripe keys, a test card is used ("Use a card that declines" tries the failed-payment path).

## Checks

```bash
npm test            # auction rules and 18+ check
npm run typecheck
npm run e2e         # a whole show against the running server (log at /tmp/nb.log)
npm run simulate    # 8 bots bidding on one spot at once
```

## What is built

| Area | Status |
|---|---|
| Email-code sign in, 18+ check, username, notifications | Done |
| Home, show pages, seller pages, shop, card pages, cart, checkout | Done |
| Live room: spot list, bid, max bid, 5-second late-bid reset, chat with report, sold list | Done |
| Host console: camera, go live, spots or singles, free provably fair giveaways, chat remove and mute | Done |
| Payments: card saved at first bid, one charge per buyer per show, 24 h to fix a declined card, refunds | Done (Stripe untested until keys are added) |
| Sellers: apply, Stripe payouts, studio for shows, listings, orders, tracking, problems, payouts | Done |
| Admin: applications, problems, chat reports, users, orders, sellers, fees and rules, CSV exports | Done |
| Live video (Daily.co) | Done (untested until `DAILY_API_KEY` is added; pictures show until then) |
| Sales tax, printed shipping labels, buyer-seller messages | Not built |

Checks: `npm run e2e`, `npx tsx scripts/e2e-seller.ts`, `npx tsx scripts/e2e-admin.ts` (reseed between runs, and wait 30 s: sign-in codes are rate-limited).

## Deploy (DigitalOcean)

`Dockerfile` and `.do/app.yaml` are ready. You need a DigitalOcean Managed MongoDB, a Spaces bucket for photos, and the secrets in the app spec (MongoDB, Stripe, Resend, Daily.co, Spaces).
Run exactly one instance: the auction clocks live in the server process.
