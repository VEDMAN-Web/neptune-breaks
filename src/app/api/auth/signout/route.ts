import { cookies } from 'next/headers';
import { ok } from '@/lib/http';
import { SESSION_COOKIE, endSession } from '@/lib/auth';

export async function POST() {
  const jar = await cookies();
  await endSession(jar.get(SESSION_COOKIE)?.value);
  jar.delete(SESSION_COOKIE);
  return ok();
}
