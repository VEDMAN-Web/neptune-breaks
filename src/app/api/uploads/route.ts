import { fail, ok } from '@/lib/http';
import { currentUser } from '@/lib/auth';
import { savePhoto } from '@/server/storage';

/** Sellers and applicants upload listing, show and banner photos here (form field "file", up to 8 at once). */
export async function POST(req: Request) {
  const u = await currentUser();
  if (!u) return fail('Sign in first', 401);
  if (!u.sellerId && u.role !== 'admin') return fail('Only sellers can upload photos', 403);
  const form = await req.formData().catch(() => null);
  const files = (form?.getAll('file') ?? []).filter((f): f is File => f instanceof File).slice(0, 8);
  if (!files.length) return fail('Pick a photo');
  try {
    const urls = [];
    for (const f of files) urls.push(await savePhoto(Buffer.from(await f.arrayBuffer())));
    return ok({ urls });
  } catch (e) {
    return fail((e as Error).message);
  }
}
