import { ObjectId } from 'mongodb';
import { fail, ok } from '@/lib/http';
import { currentUser } from '@/lib/auth';
import { cols } from '@/lib/db';
import { connectOnboarding, stripeEnabled } from '@/server/payments';

/** Opens Stripe's page where an applicant (or seller) adds ID and bank details. */
export async function POST() {
  if (!stripeEnabled()) return ok({ testMode: true });
  const u = await currentUser();
  if (!u) return fail('Sign in first', 401);
  const c = await cols();
  if (u.sellerId) {
    const s = await c.sellers.findOne({ _id: u.sellerId });
    const r = await connectOnboarding(s?.stripeAccountId ?? null, u.email, '/studio/payouts');
    await c.sellers.updateOne({ _id: u.sellerId }, { $set: { stripeAccountId: r.accountId } });
    return ok({ url: r.url });
  }
  let app = await c.applications.findOne({ userId: u._id, status: 'pending' });
  if (!app) {
    app = { _id: new ObjectId(), userId: u._id, businessName: '', city: '', bio: '', links: '', experience: '', stripeAccountId: null, payoutsReady: false, agreedAt: new Date(0), status: 'pending', note: null, createdAt: new Date(), decidedAt: null };
    await c.applications.insertOne(app);
  }
  const r = await connectOnboarding(app.stripeAccountId, u.email, '/sell');
  await c.applications.updateOne({ _id: app._id }, { $set: { stripeAccountId: r.accountId } });
  return ok({ url: r.url });
}
