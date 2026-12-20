import { z } from 'zod';
import { ObjectId } from 'mongodb';
import { body, fail, ok } from '@/lib/http';
import { currentUser } from '@/lib/auth';
import { cols } from '@/lib/db';
import { stripeEnabled } from '@/server/payments';
import { notify } from '@/server/notify';

const schema = z.object({
  businessName: z.string().trim().min(2).max(60),
  city: z.string().trim().min(2).max(60),
  bio: z.string().trim().min(10).max(400),
  links: z.string().trim().max(300),
  experience: z.string().trim().max(600),
  agree: z.literal(true),
});

export async function POST(req: Request) {
  const u = await currentUser();
  if (!u) return fail('Sign in first', 401);
  if (!u.username || !u.dob) return fail('Finish your account first', 400, { code: 'profile' });
  if (u.sellerId) return fail('You are already a seller');
  const b = await body(req, schema);
  if (!b) return fail('Fill in your shop name, city, a short description (10+ characters) and agree to the seller rules');
  const c = await cols();
  const app = await c.applications.findOne({ userId: u._id, status: 'pending' });
  if (stripeEnabled() && !app?.payoutsReady) return fail('Finish identity and bank details with Stripe first', 400, { code: 'stripe' });
  const doc = { businessName: b.businessName, city: b.city, bio: b.bio, links: b.links, experience: b.experience, agreedAt: new Date() };
  if (app) await c.applications.updateOne({ _id: app._id }, { $set: doc });
  else await c.applications.insertOne({ _id: new ObjectId(), userId: u._id, ...doc, stripeAccountId: null, payoutsReady: !stripeEnabled(), status: 'pending', note: null, createdAt: new Date(), decidedAt: null });
  const admins = await c.users.find({ role: 'admin' }).project<{ _id: ObjectId }>({ _id: 1 }).toArray();
  void notify(admins.map((a) => a._id), { kind: 'seller', title: 'New seller application', body: `${b.businessName} · ${b.city}`, href: '/admin/applications' }, { email: true });
  return ok();
}
