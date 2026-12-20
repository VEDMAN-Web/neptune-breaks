import { z } from 'zod';
import { body, fail, ok } from '@/lib/http';
import { currentUser } from '@/lib/auth';
import { cols, oid } from '@/lib/db';
import { engine } from '@/server/engine';

/** Reported chat messages: remove (optionally mute the writer) or dismiss the report. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await currentUser();
  if (me?.role !== 'admin') return fail('Admins only', 403);
  const b = await body(req, z.object({ action: z.enum(['remove', 'remove_mute', 'dismiss']) }));
  const id = oid((await params).id);
  if (!b || !id) return fail('Bad request');
  const c = await cols();
  if (b.action === 'dismiss') {
    await c.chat.updateOne({ _id: id }, { $set: { reviewed: true } });
    return ok();
  }
  const r = await engine().removeChat(me, String(id), b.action === 'remove_mute');
  return r.ok ? ok() : fail((r as { message: string }).message);
}
