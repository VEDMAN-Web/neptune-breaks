import { z } from 'zod';
import { ObjectId } from 'mongodb';
import { body, fail, ok } from '@/lib/http';
import { currentUser } from '@/lib/auth';
import { cols, oid } from '@/lib/db';
import { slugify } from '@/server/seller';
import { notify } from '@/server/notify';

/** Admin approves or turns down a seller application. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await currentUser();
  if (u?.role !== 'admin') return fail('Admins only', 403);
  const b = await body(req, z.object({ decision: z.enum(['approve', 'reject']), note: z.string().trim().max(300).optional() }));
  const id = oid((await params).id);
  if (!b || !id) return fail('Bad request');
  const c = await cols();
  const app = await c.applications.findOne({ _id: id, status: 'pending' });
  if (!app) return fail('Application not found or already decided', 404);
  if (b.decision === 'reject') {
    await c.applications.updateOne({ _id: id }, { $set: { status: 'rejected', note: b.note ?? null, decidedAt: new Date() } });
    void notify([app.userId], { kind: 'seller', title: 'Your seller application', body: b.note ? `Not approved this time: ${b.note}` : 'Not approved this time.', href: '/sell' }, { email: true });
    return ok();
  }
  let slug = slugify(app.businessName);
  if (await c.sellers.findOne({ slug })) slug = `${slug}-${id.toHexString().slice(-4)}`;
  const sellerId = new ObjectId();
  await c.sellers.insertOne({ _id: sellerId, slug, name: app.businessName, city: app.city, bio: app.bio, verified: true, banner: null, stripeAccountId: app.stripeAccountId, payoutsReady: app.payoutsReady, createdAt: new Date() });
  await c.users.updateOne({ _id: app.userId }, { $set: { sellerId, role: 'seller' } });
  await c.applications.updateOne({ _id: id }, { $set: { status: 'approved', note: b.note ?? null, decidedAt: new Date() } });
  void notify([app.userId], { kind: 'seller', title: 'You’re approved to sell!', body: 'Plan your first show or list a card.', href: '/studio' }, { email: true });
  return ok({ sellerId: String(sellerId), slug });
}
