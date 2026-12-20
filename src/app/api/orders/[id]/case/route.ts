import { z } from 'zod';
import { ObjectId } from 'mongodb';
import { body, fail, ok } from '@/lib/http';
import { currentUser } from '@/lib/auth';
import { cols } from '@/lib/db';
import { notify } from '@/server/notify';

const REPLY_DAYS = 2;

/** Buyer reports a problem with an order. `id` is the order number, e.g. NB-1A2B3C. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await currentUser();
  if (!u) return fail('Sign in first', 401);
  const b = await body(req, z.object({ reason: z.enum(['damaged', 'wrong_item', 'missing_item', 'not_arrived', 'other']), text: z.string().trim().min(5).max(1000) }));
  if (!b) return fail('Pick what went wrong and tell the seller a little more (at least 5 characters)');
  const c = await cols();
  const order = await c.orders.findOne({ number: (await params).id, buyerId: u._id });
  if (!order) return fail('Order not found', 404);
  if (order.status !== 'paid') return fail('This order was not paid, so there is nothing to report');
  if (await c.cases.findOne({ orderId: order._id, status: { $in: ['open', 'seller_replied'] } })) return fail('You already have an open request for this order');
  const now = new Date();
  await c.cases.insertOne({ _id: new ObjectId(), orderId: order._id, buyerId: u._id, sellerId: order.sellerId, reason: b.reason, status: 'open', messages: [{ from: 'buyer', text: b.text, at: now }], replyBy: new Date(now.getTime() + REPLY_DAYS * 86_400_000), createdAt: now });
  const sellerUsers = await c.users.find({ sellerId: order.sellerId }).project<{ _id: ObjectId }>({ _id: 1 }).toArray();
  void notify(sellerUsers.map((s) => s._id), { kind: 'case', title: `Problem reported on ${order.number}`, body: 'Reply within 2 days, or an admin will step in.', href: '/studio/cases' }, { email: true });
  return ok();
}
