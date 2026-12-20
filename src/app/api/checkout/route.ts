import { fail, ok } from '@/lib/http';
import { currentUser } from '@/lib/auth';
import { checkout } from '@/server/shop';

export async function POST() {
  const u = await currentUser();
  if (!u) return fail('Sign in first', 401, { code: 'join' });
  const r = await checkout(u);
  return r.ok ? ok({ orders: r.orders }) : fail(r.message, 400, { code: r.code });
}
