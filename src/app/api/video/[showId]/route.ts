import { fail, ok } from '@/lib/http';
import { currentUser } from '@/lib/auth';
import { cols, oid } from '@/lib/db';
import { videoEnabled, videoPass } from '@/server/video';

/** Returns a pass to watch (or, for the host, broadcast) a show's video. */
export async function GET(_req: Request, { params }: { params: Promise<{ showId: string }> }) {
  if (!videoEnabled()) return ok({ enabled: false });
  const id = oid((await params).showId);
  const c = await cols();
  const show = id ? await c.shows.findOne({ _id: id }) : null;
  if (!show) return fail('Show not found', 404);
  const u = await currentUser();
  const isHost = !!u && (u.role === 'admin' || (!!u.sellerId && u.sellerId.equals(show.sellerId)));
  if (!isHost && show.status !== 'live') return ok({ enabled: true, waiting: true });
  try {
    return ok({ enabled: true, ...(await videoPass(show, u, isHost)) });
  } catch (e) {
    console.error('video', e);
    return fail('Video is not available right now', 503);
  }
}
