import { z } from 'zod';
import { body, fail, ok } from '@/lib/http';
import { currentUser } from '@/lib/auth';
import { handleCase, sellerOf } from '@/server/seller';

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await currentUser();
  const seller = await sellerOf(u);
  const isAdmin = u?.role === 'admin';
  if (!seller && !isAdmin) return fail('Not allowed', 403);
  const b = await body(req, z.object({ action: z.enum(['reply', 'refund', 'close']), text: z.string().max(1000).default(''), amountCents: z.number().int().optional() }));
  if (!b) return fail('Bad request');
  const r = await handleCase(isAdmin && !seller ? 'admin' : 'seller', isAdmin && !seller ? null : seller!._id, (await params).id, b.action, b.text ?? '', b.amountCents);
  return r.ok ? ok() : fail(r.message);
}
