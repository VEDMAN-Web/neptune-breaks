import { z } from 'zod';
import { body, fail, ok } from '@/lib/http';
import { currentUser } from '@/lib/auth';
import { startCardSetup, stripeEnabled } from '@/server/payments';

export async function POST(req: Request) {
  if (!stripeEnabled()) return ok({ testMode: true });
  const u = await currentUser();
  if (!u) return fail('Sign in first', 401);
  const b = await body(req, z.object({ next: z.string().startsWith('/').max(200) }));
  return ok({ url: await startCardSetup(u, b?.next ?? '/account') });
}
