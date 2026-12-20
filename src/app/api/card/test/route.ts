import { z } from 'zod';
import { body, fail, ok } from '@/lib/http';
import { currentUser } from '@/lib/auth';
import { cols } from '@/lib/db';
import { fakeCard, stripeEnabled } from '@/server/payments';

/** Test mode only: saves a fake card. Turned off as soon as Stripe keys are added. */
export async function POST(req: Request) {
  if (stripeEnabled()) return fail('Test cards are off', 404);
  const u = await currentUser();
  if (!u) return fail('Sign in first', 401);
  const b = await body(req, z.object({ declines: z.boolean() }));
  if (!b) return fail('Bad request');
  const card = fakeCard(b.declines);
  await (await cols()).users.updateOne({ _id: u._id }, { $set: { card } });
  return ok({ card: `${card.brand} ${card.last4}` });
}
