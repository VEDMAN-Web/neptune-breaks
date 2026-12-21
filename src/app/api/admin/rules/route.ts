import { z } from 'zod';
import { body, fail, ok } from '@/lib/http';
import { currentUser } from '@/lib/auth';
import { cols } from '@/lib/db';

export async function POST(req: Request) {
  const me = await currentUser();
  if (me?.role !== 'admin') return fail('Admins only', 403);
  const b = await body(req, z.object({
    feePercent: z.number().min(0).max(30),
    shippingCents: z.number().int().min(0).max(10_000),
    newAccountLimitCents: z.number().int().min(1_000).max(10_000_000),
    antiSnipe: z.boolean(),
    payoutHoldDays: z.number().int().min(0).max(30),
  }));
  if (!b) return fail('Check the numbers: fee 0 to 30%, shipping $0 to $100, new-account limit at least $10, hold 0 to 30 days');
  await (await cols()).settings.updateOne({ _id: 'rules' }, { $set: { ...b, updatedAt: new Date(), updatedBy: me.username ?? me.email } }, { upsert: true });
  return ok();
}
