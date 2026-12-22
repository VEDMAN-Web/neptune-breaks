import { fail, ok } from '@/lib/http';
import { currentUser } from '@/lib/auth';
import { CONTENT_KEYS, getContent, saveContent, type ContentKey } from '@/lib/content';

const isKey = (k: string): k is ContentKey => (CONTENT_KEYS as string[]).includes(k);

export async function GET(_req: Request, { params }: { params: Promise<{ key: string }> }) {
  const me = await currentUser();
  if (me?.role !== 'admin') return fail('Admins only', 403);
  const { key } = await params;
  if (!isKey(key)) return fail('Unknown content section', 404);
  return ok({ data: await getContent(key) });
}

export async function PUT(req: Request, { params }: { params: Promise<{ key: string }> }) {
  const me = await currentUser();
  if (me?.role !== 'admin') return fail('Admins only', 403);
  const { key } = await params;
  if (!isKey(key)) return fail('Unknown content section', 404);
  let data: unknown;
  try { data = await req.json(); } catch { return fail('Send the section as JSON'); }
  const saved = await saveContent(key, data, me.username ?? me.email);
  return ok({ data: saved });
}
