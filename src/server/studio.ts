import 'server-only';
import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/auth';
import { sellerOf } from './seller';

/** For studio pages: the signed-in seller, or a redirect to the sell page. */
export async function requireSeller() {
  const s = await sellerOf(await currentUser());
  if (!s) redirect('/sell');
  return s;
}

/** For admin pages: the signed-in admin, or a redirect home. */
export async function requireAdmin() {
  const u = await currentUser();
  if (u?.role !== 'admin') redirect('/');
  return u;
}
