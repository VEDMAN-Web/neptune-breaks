import { z } from 'zod';
import { body, fail, ok } from '@/lib/http';
import { currentUser } from '@/lib/auth';
import { cols, oid } from '@/lib/db';

const schema = z.object({ listingId: z.string() });

export async function POST(req: Request) {
  const u = await currentUser();
  if (!u) return fail('Join free to shop', 401);
  const b = await body(req, schema);
  const id = b && oid(b.listingId);
  const c = await cols();
  const l = id ? await c.listings.findOne({ _id: id }) : null;
  if (!l) return fail('Card not found', 404);
  if (l.status !== 'active') return fail('Sorry, this card just sold');
  if (u.sellerId && u.sellerId.equals(l.sellerId)) return fail('This is your own listing');
  if (!(u.cart ?? []).some((x) => x.listingId.equals(l._id))) await c.users.updateOne({ _id: u._id }, { $push: { cart: { listingId: l._id, addedAt: new Date() } } });
  return ok({ count: (u.cart?.length ?? 0) + 1 });
}

export async function DELETE(req: Request) {
  const u = await currentUser();
  if (!u) return fail('Sign in first', 401);
  const b = await body(req, schema);
  const id = b && oid(b.listingId);
  if (!id) return fail('Bad request');
  await (await cols()).users.updateOne({ _id: u._id }, { $pull: { cart: { listingId: id } } });
  return ok();
}
