import { z } from 'zod';
import { body, fail, ok } from '@/lib/http';
import { currentUser } from '@/lib/auth';
import { fulfil, sellerOf } from '@/server/seller';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const seller = await sellerOf(await currentUser());
  if (!seller) return fail('Sellers only', 403);
  const b = await body(req, z.object({ action: z.enum(['pack', 'ship', 'deliver']), carrier: z.string().max(20).optional(), number: z.string().max(60).optional() }));
  if (!b) return fail('Bad request');
  const r = await fulfil(seller._id, (await params).id, b.action, b.action === 'ship' ? { carrier: b.carrier ?? '', number: b.number ?? '' } : undefined);
  return r.ok ? ok() : fail(r.message);
}
