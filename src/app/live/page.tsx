import { redirect } from 'next/navigation';
import { cols } from '@/lib/db';

export const dynamic = 'force-dynamic';

/** The Live menu link: straight into the show that is on now, or the schedule when nothing is live. */
export default async function LiveNow() {
  const live = await (await cols()).shows.findOne({ status: 'live' }, { sort: { startsAt: -1 } });
  redirect(live ? `/live/${live.slug}` : '/breaks');
}
