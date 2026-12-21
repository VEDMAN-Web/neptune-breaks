import { z } from 'zod';
import { body, fail, ok } from '@/lib/http';
import { currentUser, isAdult, readiness } from '@/lib/auth';
import { cols } from '@/lib/db';

export async function POST(req: Request) {
  const u = await currentUser();
  if (!u) return fail('Sign in first', 401);
  const b = await body(req, z.object({ username: z.string().regex(/^[a-zA-Z0-9_.]{3,20}$/), dob: z.string(), agree: z.literal(true) }));
  if (!b) return fail('Pick a username (3 to 20 letters, numbers, . or _), add your date of birth and agree to the rules');
  if (!isAdult(b.dob)) return fail('You must be 18 or older to bid or buy');
  const c = await cols();
  const taken = await c.users.findOne({ username: b.username.toLowerCase(), _id: { $ne: u._id } });
  if (taken) return fail('That username is taken');
  await c.users.updateOne({ _id: u._id }, { $set: { username: b.username.toLowerCase(), dob: b.dob, agreedAt: new Date() } });
  return ok(readiness({ ...u, username: b.username, dob: b.dob, agreedAt: new Date() }));
}
