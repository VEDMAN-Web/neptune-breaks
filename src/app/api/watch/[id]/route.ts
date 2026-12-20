import { fail, ok } from '@/lib/http';
import { currentUser } from '@/lib/auth';
import { cols, oid } from '@/lib/db';

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await currentUser();
  if (!u) return fail('Join free to save cards', 401);
  const id = oid((await params).id);
  const c = await cols();
  if (!id || !(await c.listings.findOne({ _id: id }))) return fail('Card not found', 404);
  const on = (u.watch ?? []).some((w) => w.equals(id));
  await c.users.updateOne({ _id: u._id }, on ? { $pull: { watch: id } } : { $addToSet: { watch: id } });
  return ok({ watching: !on });
}
