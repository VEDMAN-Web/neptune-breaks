import { ObjectId } from 'mongodb';
import { body, fail, ok } from '@/lib/http';
import { currentUser } from '@/lib/auth';
import { cols, oid } from '@/lib/db';
import { sellerOf } from '@/server/seller';
import { notify } from '@/server/notify';
import { listingSchema, okCover, titleOf } from '@/lib/validate';

async function own(id: string) {
  const seller = await sellerOf(await currentUser());
  const _id = oid(id);
  if (!seller || !_id) return null;
  const c = await cols();
  const l = await c.listings.findOne({ _id, sellerId: seller._id });
  return l ? { c, l } : null;
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const o = await own((await params).id);
  if (!o) return fail('Card not found', 404);
  if (o.l.status === 'sold') return fail('Sold cards cannot be changed');
  const b = await body(req, listingSchema);
  if (!b) return fail('Check the card details and price');
  if (b.status === 'active' && !b.photos.length) return fail('Add at least one photo');
  if (!b.photos.every((p) => okCover(p))) return fail('Upload photos with the photo button');
  await o.c.listings.updateOne({ _id: o.l._id }, { $set: { title: titleOf(b), player: b.player, sport: b.sport, year: b.year, set: b.set, grade: b.grade, priceCents: b.priceCents, description: b.description, photos: b.photos, status: b.status } });
  // Price drop: tell everyone watching this card.
  if (b.status === 'active' && b.priceCents < o.l.priceCents) {
    const fans = await o.c.users.find({ watch: o.l._id }).project<{ _id: ObjectId }>({ _id: 1 }).toArray();
    void notify(fans.map((f) => f._id), { kind: 'price_drop', title: 'Price drop on your watchlist', body: `${titleOf(b)} is now $${(b.priceCents / 100).toFixed(2)} (was $${(o.l.priceCents / 100).toFixed(2)}).`, href: `/card/${o.l.slug}` });
  }
  return ok();
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const o = await own((await params).id);
  if (!o) return fail('Card not found', 404);
  if (o.l.status === 'sold') return fail('Sold cards stay on record');
  await o.c.listings.deleteOne({ _id: o.l._id });
  await o.c.users.updateMany({}, { $pull: { cart: { listingId: o.l._id }, watch: o.l._id } });
  return ok();
}
