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

## What is built (phase 1)

| Area | Status |
|---|---|
| Email-code sign in, 18+ check, username | Done |
| Home, show page (countdown, reminders, star teams), rules | Done |
| Live room: spot list, bid, max bid, 5-second late-bid reset, outbid alerts, chat, sold list | Done |
| Host console: go live, start spots or singles, giveaways, end show | Done |
| Card saved via Stripe at first bid, one charge per buyer at show end, 24 h to fix a declined card | Done (Stripe untested until keys are added) |
| Free, provably fair giveaways with a public check page | Done |
| $500 limit for new accounts | Done |
| Video (Daily.co) | Next phase |
| Shop, cart, shipping labels, notifications, seller apply and payouts, admin | Later phases |

## Deploy (DigitalOcean)

`Dockerfile` and `.do/app.yaml` are ready. You need a DigitalOcean Managed MongoDB and the secrets in the app spec.
Run exactly one instance: the auction clocks live in the server process.
