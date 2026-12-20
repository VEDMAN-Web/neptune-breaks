import { z } from 'zod';
import { body, fail, ok } from '@/lib/http';
import { currentUser } from '@/lib/auth';
import { cols, oid } from '@/lib/db';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await currentUser();
  if (me?.role !== 'admin') return fail('Admins only', 403);
  const b = await body(req, z.object({ action: z.enum(['mute', 'unmute', 'ban', 'unban', 'lift_limit']) }));
  const id = oid((await params).id);
  if (!b || !id) return fail('Bad request');
  if (id.equals(me._id)) return fail('You can’t change your own account here');
  const c = await cols();
  const set = { mute: { muted: true }, unmute: { muted: false }, ban: { banned: true }, unban: { banned: false }, lift_limit: { spendLimitCents: null } }[b.action];
  const r = await c.users.updateOne({ _id: id }, { $set: set });
  if (!r.matchedCount) return fail('User not found', 404);
  if (b.action === 'ban') await c.sessions.deleteMany({ userId: id });
  return ok();
}
