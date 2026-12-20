import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { UPLOAD_DIR } from '@/server/storage';

/** Serves photos saved on this machine (local use only; production uses DigitalOcean Spaces). */
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  const name = (await params).name;
  if (!/^[a-z0-9-]+\.webp$/.test(name)) return new Response('Not found', { status: 404 });
  try {
    const buf = await readFile(path.join(UPLOAD_DIR, name));
    return new Response(new Uint8Array(buf), { headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=31536000, immutable' } });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
