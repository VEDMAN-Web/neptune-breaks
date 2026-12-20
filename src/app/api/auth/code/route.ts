import { z } from 'zod';
import { body, fail, ok } from '@/lib/http';
import { normEmail, sendCode } from '@/lib/auth';

const lastSent = new Map<string, number>();

export async function POST(req: Request) {
  const b = await body(req, z.object({ email: z.string().email().max(200) }));
  if (!b) return fail('Enter a valid email');
  const email = normEmail(b.email);
  if (Date.now() - (lastSent.get(email) ?? 0) < 30_000) return fail('Wait 30 seconds before asking for another code', 429);
  lastSent.set(email, Date.now());
  const code = await sendCode(email);
  // Test servers only: no email is sent, so the code is shown on screen.
  const showCode = process.env.SHOW_TEST_CODES === '1' && !process.env.RESEND_API_KEY;
  return ok(showCode ? { testCode: code } : {});
}
