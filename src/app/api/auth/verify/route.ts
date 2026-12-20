import { z } from 'zod';
import { cookies } from 'next/headers';
import { body, fail, ok } from '@/lib/http';
import { createSession, normEmail, readiness, sessionCookie, verifyCode } from '@/lib/auth';

export async function POST(req: Request) {
  const b = await body(req, z.object({ email: z.string().email(), code: z.string().regex(/^\d{6}$/) }));
  if (!b) return fail('Enter the 6-digit code');
  const r = await verifyCode(normEmail(b.email), b.code);
  if (!r.ok) return fail(r.message);
  (await cookies()).set(sessionCookie(await createSession(r.user._id)));
  return ok({ isNew: r.isNew, ...readiness(r.user) });
}
