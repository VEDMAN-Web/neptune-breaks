import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth';
import { cols } from '@/lib/db';
import { connectReady } from '@/server/payments';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const next = url.searchParams.get('next') ?? '/sell';
  const safe = next.startsWith('/') && !next.startsWith('//') ? next : '/sell';
  const u = await currentUser();
  if (u) {
    const c = await cols();
    if (u.sellerId) {
      const s = await c.sellers.findOne({ _id: u.sellerId });
      if (s?.stripeAccountId) await c.sellers.updateOne({ _id: s._id }, { $set: { payoutsReady: await connectReady(s.stripeAccountId) } });
    } else {
      const app = await c.applications.findOne({ userId: u._id, status: 'pending' });
      if (app?.stripeAccountId) await c.applications.updateOne({ _id: app._id }, { $set: { payoutsReady: await connectReady(app.stripeAccountId) } });
    }
  }
  return NextResponse.redirect(new URL(safe, process.env.PUBLIC_URL || url.origin));
}
