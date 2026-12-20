import { ObjectId } from 'mongodb';
import { body, fail, ok } from '@/lib/http';
import { currentUser } from '@/lib/auth';
import { cols } from '@/lib/db';
import { sellerOf, slugify } from '@/server/seller';
import { SPOT_PRESETS, customSpots } from '@/lib/spots';
import { okCover, showSchema } from '@/lib/validate';

const ARTS = ['linear-gradient(160deg,#3C8DF0,#1A3F90)', 'linear-gradient(160deg,#18A999,#0B5F57)', 'linear-gradient(160deg,#C04BD8,#6B1F86)', 'linear-gradient(160deg,#E8B33A,#8A5A0B)'];
export async function POST(req: Request) {
  const seller = await sellerOf(await currentUser());
  if (!seller) return fail('Sellers only', 403);
  const b = await body(req, showSchema);
  if (!b) return fail('Give the show a title (4+ characters) and a start time');
  const startsAt = new Date(b.startsAt);
  if (startsAt.getTime() < Date.now() - 5 * 60_000) return fail('Pick a time in the future');
  if (!okCover(b.cover)) return fail('Pick a cover photo from the list or upload one');
  const spots = b.format === 'singles' ? [] : b.preset === 'custom' ? customSpots(b.customSpots) : b.preset === 'none' ? [] : SPOT_PRESETS[b.preset].spots;
  if (b.format === 'team' && !spots.length) return fail('A team break needs spots. Pick a team list or type your own.');
  const c = await cols();
  let slug = slugify(b.title);
  if (await c.shows.findOne({ slug })) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
  const _id = new ObjectId();
  await c.shows.insertOne({ _id, slug, sellerId: seller._id, title: b.title, format: b.format, startsAt, status: 'scheduled', boxNote: b.boxNote, art: ARTS[_id.getTimestamp().getSeconds() % ARTS.length], cover: b.cover, spots, videoUrl: null, remindedCount: 0, endedAt: null, createdAt: new Date() });
  return ok({ id: String(_id), slug });
}
