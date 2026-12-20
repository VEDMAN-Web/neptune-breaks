import { z } from 'zod';
import { body, fail, ok } from '@/lib/http';
import { currentUser } from '@/lib/auth';
import { cols, oid } from '@/lib/db';

/** Suspending a seller hides their cards and stops payouts until an admin lifts it. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if ((await currentUser())?.role !== 'admin') return fail('Admins only', 403);
  const b = await body(req, z.object({ action: z.enum(['suspend', 'unsuspend']) }));
  const id = oid((await params).id);
  if (!b || !id) return fail('Bad request');
  const c = await cols();
  const on = b.action === 'suspend';
  const r = await c.sellers.updateOne({ _id: id }, { $set: { suspended: on } });
  if (!r.matchedCount) return fail('Seller not found', 404);
  if (on) await c.listings.updateMany({ sellerId: id, status: 'active' }, { $set: { status: 'draft' } });
  return ok();
}
