import { NextResponse } from 'next/server';
import type { z, ZodTypeAny } from 'zod';

export const ok = (data: Record<string, unknown> = {}) => NextResponse.json({ ok: true, ...data });
export const fail = (message: string, status = 400, extra: Record<string, unknown> = {}) => NextResponse.json({ ok: false, message, ...extra }, { status });

export async function body<S extends ZodTypeAny>(req: Request, schema: S): Promise<z.infer<S> | null> {
  try { const r = schema.safeParse(await req.json()); return r.success ? r.data : null; } catch { return null; }
}
