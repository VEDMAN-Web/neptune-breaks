import { fail, ok } from '@/lib/http';
import { currentUser } from '@/lib/auth';
import { cols } from '@/lib/db';

/** Turns email alerts (show reminders, shipping, payment problems) on or off. */
export async function POST() {
  const u = await currentUser();
  if (!u) return fail('Sign in first', 401);
  const on = u.emailAlerts === false;
  await (await cols()).users.updateOne({ _id: u._id }, { $set: { emailAlerts: on } });
  return ok({ on });
}
