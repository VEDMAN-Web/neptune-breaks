import { ObjectId } from 'mongodb';
import { body, fail, ok } from '@/lib/http';
import { currentUser } from '@/lib/auth';
import { cols } from '@/lib/db';
import { sellerOf, slugify } from '@/server/seller';
import { listingSchema, okCover, titleOf } from '@/lib/validate';

export async function POST(req: Request) {
  const seller = await sellerOf(await currentUser());
  if (!seller) return fail('Sellers only', 403);
  const b = await body(req, listingSchema);
  if (!b) return fail('Fill in player, year, set, sport, grade and a price of at least $1');
  if (b.status === 'active' && !b.photos.length) return fail('Add at least one photo (front of the card)');
  if (!b.photos.every((p) => okCover(p))) return fail('Upload photos with the photo button');
  const c = await cols();
  const title = titleOf(b);
  let slug = slugify(`${title} ${b.grade}`);
  if (await c.listings.findOne({ slug })) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
  const _id = new ObjectId();
  await c.listings.insertOne({ _id, slug, sellerId: seller._id, title, player: b.player, sport: b.sport, year: b.year, set: b.set, grade: b.grade, priceCents: b.priceCents, status: b.status, art: 'linear-gradient(160deg,#5B45F0,#2C1E8F)', photos: b.photos, description: b.description, createdAt: new Date(), soldAt: null });
  return ok({ id: String(_id), slug });
}
