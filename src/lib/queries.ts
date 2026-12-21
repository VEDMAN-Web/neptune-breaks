import 'server-only';
import { cols, type Show } from './db';

export type ShowCard = { id: string; slug: string; title: string; status: Show['status']; format: Show['format']; startsAt: Date; art: string; cover: string | null; remindedCount: number; sellerName: string; spotsLeft: number | null };

/** Live shows first, then the next scheduled ones. */
export async function upcomingShows(limit = 8): Promise<ShowCard[]> {
  const c = await cols();
  const shows = await c.shows.find({ status: { $in: ['live', 'scheduled'] } }).sort({ status: 1, startsAt: 1 }).limit(limit).toArray();
  const sellers = new Map((await c.sellers.find({ _id: { $in: shows.map((s) => s.sellerId) } }).toArray()).map((s) => [String(s._id), s.name]));
  const taken = await c.items.aggregate<{ _id: unknown; n: number }>([
    { $match: { showId: { $in: shows.map((s) => s._id) }, status: { $in: ['sold', 'live'] }, spotKey: { $ne: null } } },
    { $group: { _id: '$showId', n: { $sum: 1 } } },
  ]).toArray();
  const takenBy = new Map(taken.map((t) => [String(t._id), t.n]));
  return shows
    .sort((a, b) => (a.status === 'live' ? -1 : 0) - (b.status === 'live' ? -1 : 0) || a.startsAt.getTime() - b.startsAt.getTime())
    .map((s) => ({
      id: String(s._id), slug: s.slug, title: s.title, status: s.status, format: s.format, startsAt: s.startsAt, art: s.art, cover: s.cover ?? null, remindedCount: s.remindedCount,
      sellerName: sellers.get(String(s.sellerId)) ?? '', spotsLeft: s.spots.length ? s.spots.length - (takenBy.get(String(s._id)) ?? 0) : null,
    }));
}

export async function showBySlug(slug: string) {
  const c = await cols();
  const show = await c.shows.findOne({ slug });
  if (!show) return null;
  const seller = await c.sellers.findOne({ _id: show.sellerId });
  return { show, seller };
}
