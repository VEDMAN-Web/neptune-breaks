import { fail, ok } from '@/lib/http';
import { currentUser } from '@/lib/auth';
import { engine } from '@/server/engine';

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await currentUser();
  if (!u) return fail('Sign in first', 401);
  const r = await engine().retry(u, (await params).id);
  return r.ok ? ok() : fail(r.message);
}
