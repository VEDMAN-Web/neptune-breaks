import { fail, ok } from '@/lib/http';
import { currentUser } from '@/lib/auth';
import { cols } from '@/lib/db';
import { markDelivered } from '@/server/seller';

/** Buyer confirms the box arrived. `id` is the order number. */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await currentUser();
  if (!u) return fail('Sign in first', 401);
  const o = await (await cols()).orders.findOne({ number: (await params).id, buyerId: u._id });
  if (!o) return fail('Order not found', 404);
  if (o.fulfilment !== 'shipped') return fail('This order has not shipped yet');
  await markDelivered(o);
  return ok();
}
