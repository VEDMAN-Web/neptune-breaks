import { NextResponse } from 'next/server';
import type { ZodType } from 'zod';

export const ok = (data: Record<string, unknown> = {}) => NextResponse.json({ ok: true, ...data });
export const fail = (message: string, status = 400, extra: Record<string, unknown> = {}) => NextResponse.json({ ok: false, message, ...extra }, { status });

export async function body<T>(req: Request, schema: ZodType<T>): Promise<T | null> {
  try { const r = schema.safeParse(await req.json()); return r.success ? r.data : null; } catch { return null; }
}
