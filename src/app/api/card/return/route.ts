import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth';
import { cols } from '@/lib/db';
import { finishCardSetup } from '@/server/payments';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const next = url.searchParams.get('next') || '/account';
  const safeNext = next.startsWith('/') && !next.startsWith('//') ? next : '/account';
  const u = await currentUser();
  const sid = url.searchParams.get('session_id');
  if (u && sid) {
    const { card, userId } = await finishCardSetup(sid);
    // Only save a card that was set up by this same signed-in user.
    if (userId === String(u._id)) await (await cols()).users.updateOne({ _id: u._id }, { $set: { card } });
  }
  return NextResponse.redirect(new URL(safeNext, process.env.PUBLIC_URL || url.origin));
}
