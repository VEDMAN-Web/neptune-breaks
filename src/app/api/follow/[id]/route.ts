import { fail, ok } from '@/lib/http';
import { currentUser } from '@/lib/auth';
import { cols, oid } from '@/lib/db';

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await currentUser();
  if (!u) return fail('Join free to follow sellers', 401);
  const id = oid((await params).id);
  const c = await cols();
  if (!id || !(await c.sellers.findOne({ _id: id }))) return fail('Seller not found', 404);
  const on = (u.following ?? []).some((f) => f.equals(id));
  await c.users.updateOne({ _id: u._id }, on ? { $pull: { following: id } } : { $addToSet: { following: id } });
  return ok({ following: !on, followers: await c.users.countDocuments({ following: id }) });
}
