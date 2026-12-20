import { fail, ok, body } from '@/lib/http';
import { currentUser } from '@/lib/auth';
import { cols, oid } from '@/lib/db';
import { sellerOf } from '@/server/seller';
import { SPOT_PRESETS, customSpots } from '@/lib/spots';
import { okCover, showSchema } from '@/lib/validate';

async function own(id: string) {
  const seller = await sellerOf(await currentUser());
  const _id = oid(id);
  if (!seller || !_id) return null;
  const c = await cols();
  const show = await c.shows.findOne({ _id, sellerId: seller._id });
  return show ? { c, show } : null;
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const o = await own((await params).id);
  if (!o) return fail('Show not found', 404);
  if (o.show.status !== 'scheduled') return fail('Live or ended shows cannot be edited');
  const b = await body(req, showSchema);
  if (!b) return fail('Check the title and start time');
  if (!okCover(b.cover)) return fail('Pick a cover photo from the list or upload one');
  const spots = b.format === 'singles' ? [] : b.preset === 'custom' ? customSpots(b.customSpots) : b.preset === 'none' ? o.show.spots : SPOT_PRESETS[b.preset].spots;
  await o.c.shows.updateOne({ _id: o.show._id }, { $set: { title: b.title, format: b.format, startsAt: new Date(b.startsAt), boxNote: b.boxNote, cover: b.cover, spots } });
  return ok();
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const o = await own((await params).id);
  if (!o) return fail('Show not found', 404);
  if (o.show.status !== 'scheduled') return fail('Only shows that have not started can be deleted');
  await o.c.shows.deleteOne({ _id: o.show._id });
  await o.c.users.updateMany({ reminders: o.show._id }, { $pull: { reminders: o.show._id } });
  return ok();
}
