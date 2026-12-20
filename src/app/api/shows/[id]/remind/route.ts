import { fail, ok } from '@/lib/http';
import { currentUser } from '@/lib/auth';
import { cols, oid } from '@/lib/db';

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await currentUser();
  if (!u) return fail('Join free to set reminders', 401);
  const id = oid((await params).id);
  const c = await cols();
  if (!id || !(await c.shows.findOne({ _id: id }))) return fail('Show not found', 404);
  const on = u.reminders.some((r) => r.equals(id));
  await c.users.updateOne({ _id: u._id }, on ? { $pull: { reminders: id } } : { $addToSet: { reminders: id } });
  const s = await c.shows.findOneAndUpdate({ _id: id }, { $inc: { remindedCount: on ? -1 : 1 } }, { returnDocument: 'after' });
  return ok({ reminding: !on, count: s?.remindedCount ?? 0 });
}
