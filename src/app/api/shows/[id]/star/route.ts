import { z } from 'zod';
import { body, fail, ok } from '@/lib/http';
import { currentUser } from '@/lib/auth';
import { cols, oid } from '@/lib/db';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await currentUser();
  if (!u) return fail('Join free to star teams', 401);
  const id = oid((await params).id);
  const b = await body(req, z.object({ key: z.string().max(10) }));
  const c = await cols();
  const show = id ? await c.shows.findOne({ _id: id }) : null;
  if (!show || !b || !show.spots.some((s) => s.key === b.key)) return fail('Not found', 404);
  const list = u.stars[String(id)] ?? [];
  const next = list.includes(b.key) ? list.filter((k) => k !== b.key) : [...list, b.key];
  await c.users.updateOne({ _id: u._id }, { $set: { [`stars.${id}`]: next } });
  return ok({ stars: next });
}
