import { cookies } from 'next/headers';
import type { User } from './db';
import { SESSION_COOKIE, userFromToken } from './session';

export * from './session';

export async function currentUser(): Promise<User | null> {
  const jar = await cookies();
  return userFromToken(jar.get(SESSION_COOKIE)?.value);
}
