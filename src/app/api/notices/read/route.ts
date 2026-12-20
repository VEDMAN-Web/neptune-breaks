import { z } from 'zod';
import { body, fail, ok } from '@/lib/http';
import { currentUser } from '@/lib/auth';
import { cols, oid } from '@/lib/db';

/** Marks one notification (id) or all of them as read. */
export async function POST(req: Request) {
  const u = await currentUser();
  if (!u) return fail('Sign in first', 401);
  const b = await body(req, z.object({ id: z.string().optional() }));
  const c = await cols();
  const one = b?.id ? oid(b.id) : null;
  if (b?.id && !one) return fail('Bad request');
  const filter = one ? { _id: one, userId: u._id } : { userId: u._id, readAt: null };
  await c.notices.updateMany(filter, { $set: { readAt: new Date() } });
  return ok();
}
