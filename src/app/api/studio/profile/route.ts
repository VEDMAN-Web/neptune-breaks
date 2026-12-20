import { z } from 'zod';
import { body, fail, ok } from '@/lib/http';
import { currentUser } from '@/lib/auth';
import { cols } from '@/lib/db';
import { sellerOf } from '@/server/seller';
import { okCover } from '@/lib/validate';

export async function POST(req: Request) {
  const seller = await sellerOf(await currentUser());
  if (!seller) return fail('Sellers only', 403);
  const b = await body(req, z.object({ bio: z.string().trim().max(400), city: z.string().trim().min(2).max(60), banner: z.string().max(400).nullable() }));
  if (!b || !okCover(b.banner)) return fail('Check your city and banner photo');
  await (await cols()).sellers.updateOne({ _id: seller._id }, { $set: { bio: b.bio, city: b.city, banner: b.banner } });
  return ok();
}
